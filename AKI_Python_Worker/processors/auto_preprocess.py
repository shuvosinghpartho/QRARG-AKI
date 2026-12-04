"""
AKI Python Worker — Automatic Preprocessing Processor
Performs automated dataset analysis, cleaning, filtering, and preprocessing
while preserving target column integrity and preventing data leakage.
"""
import os
import re
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler, RobustScaler, LabelEncoder


def analyze_dataset(df, target_column=None):
    """
    Perform comprehensive dataset analysis.
    Identifies data types, missing values, duplicates, outliers, and potential quality issues.
    """
    total_rows, total_cols = df.shape
    duplicate_rows = int(df.duplicated().sum())

    missing_per_col = df.isnull().sum().to_dict()
    total_missing = int(sum(missing_per_col.values()))

    column_types = {}
    outlier_counts = {}
    constant_columns = []
    id_like_columns = []
    sparse_columns = []

    id_pattern = re.compile(r'^(id|_id|uuid|patient_id|subject_id|row_id|index)$', re.IGNORECASE)

    for col in df.columns:
        # Check sparsity
        null_count = missing_per_col[col]
        if total_rows > 0 and (null_count / total_rows) > 0.80:
            sparse_columns.append(col)

        # Check constant
        unique_non_null = df[col].dropna().unique()
        if len(unique_non_null) <= 1:
            constant_columns.append(col)

        # Check if ID-like column
        is_id_name = bool(id_pattern.match(str(col).strip()))
        if (is_id_name or (len(unique_non_null) == total_rows and total_rows > 20)) and col != target_column:
            id_like_columns.append(col)

        # Determine type
        if pd.api.types.is_numeric_dtype(df[col]):
            column_types[col] = 'numeric'
            # Outlier detection using IQR
            series = pd.to_numeric(df[col], errors='coerce').dropna()
            if len(series) > 4:
                q25, q75 = series.quantile(0.25), series.quantile(0.75)
                iqr = q75 - q25
                if iqr > 0:
                    outliers = series[(series < (q25 - 1.5 * iqr)) | (series > (q75 + 1.5 * iqr))]
                    if len(outliers) > 0:
                        outlier_counts[col] = int(len(outliers))
        elif pd.api.types.is_datetime64_any_dtype(df[col]):
            column_types[col] = 'datetime'
        else:
            # Check if coercible to numeric
            non_null = df[col].dropna()
            numeric_coerced = pd.to_numeric(non_null, errors='coerce')
            if len(non_null) > 0 and (numeric_coerced.notnull().sum() / len(non_null)) > 0.85:
                column_types[col] = 'numeric'
            else:
                column_types[col] = 'categorical'

    numeric_cols = [c for c, t in column_types.items() if t == 'numeric']
    categorical_cols = [c for c, t in column_types.items() if t == 'categorical']
    total_outliers = sum(outlier_counts.values())

    return {
        'total_rows': total_rows,
        'total_cols': total_cols,
        'duplicate_rows': duplicate_rows,
        'total_missing': total_missing,
        'missing_per_col': missing_per_col,
        'column_types': column_types,
        'numeric_cols': numeric_cols,
        'categorical_cols': categorical_cols,
        'outlier_counts': outlier_counts,
        'total_outliers': total_outliers,
        'constant_columns': constant_columns,
        'id_like_columns': id_like_columns,
        'sparse_columns': sparse_columns
    }


def determine_target_column(df, payload):
    """Safely identify target column from payload or heuristics."""
    if payload.get('target_column') and payload['target_column'] in df.columns:
        return payload['target_column']
    if payload.get('target') and payload['target'] in df.columns:
        return payload['target']
    
    # Common target heuristics
    for candidate in ['AKI_Stage', 'aki_stage', 'AKI', 'aki', 'target', 'label', 'outcome', 'status']:
        if candidate in df.columns:
            return candidate
            
    # Default to last column
    return df.columns[-1] if len(df.columns) > 0 else None


def process_auto_preprocess(payload, df):
    """
    Execute full automated cleaning, filtering, and preprocessing pipeline.
    
    Returns:
        tuple: (df_transformed, error_message, summary_report)
    """
    try:
        if df is None or len(df) == 0:
            return df, "Input dataset is empty", None

        df_work = df.copy()
        rows_before, cols_before = df_work.shape
        operations = []

        # 0. Identify Target Column & Problem Type
        target_column = determine_target_column(df_work, payload)
        if not target_column:
            return df, "Could not determine target column for dataset", None

        problem_type = payload.get('problem_type') or ('Classification' if df_work[target_column].nunique() <= 10 else 'Regression')

        # 1. Dataset Analysis
        analysis = analyze_dataset(df_work, target_column)
        operations.append({
            'category': 'Analysis',
            'operation': f"Analyzed {rows_before} rows and {cols_before} columns. Detected {len(analysis['numeric_cols'])} numeric and {len(analysis['categorical_cols'])} categorical features."
        })

        if analysis['total_missing'] > 0:
            operations.append({
                'category': 'Analysis',
                'operation': f"Detected {analysis['total_missing']} missing values across {sum(1 for v in analysis['missing_per_col'].values() if v > 0)} columns."
            })
        if analysis['duplicate_rows'] > 0:
            operations.append({
                'category': 'Analysis',
                'operation': f"Detected {analysis['duplicate_rows']} duplicate records."
            })
        if analysis['total_outliers'] > 0:
            operations.append({
                'category': 'Analysis',
                'operation': f"Detected {analysis['total_outliers']} statistical outliers across {len(analysis['outlier_counts'])} numerical features."
            })

        # 2. Automatic Cleaning
        # A. Remove exact duplicate rows
        if analysis['duplicate_rows'] > 0:
            dupes_count = int(df_work.duplicated().sum())
            df_work = df_work.drop_duplicates().reset_index(drop=True)
            operations.append({
                'category': 'Cleaning',
                'operation': f"Removed {dupes_count} duplicate rows to ensure sample uniqueness."
            })

        # B. Clean inconsistent representations & whitespace
        for col in df_work.columns:
            if df_work[col].dtype == 'object':
                df_work[col] = df_work[col].astype(str).str.strip()
                df_work[col] = df_work[col].replace(['?', 'NA', 'N/A', 'null', 'NULL', 'None', 'nan', 'NaN', ''], np.nan)

        # Replace infinite values with NaN
        df_work = df_work.replace([np.inf, -np.inf], np.nan)

        # C. Target Column Integrity: drop rows where target is missing
        if df_work[target_column].isnull().any():
            missing_target_count = int(df_work[target_column].isnull().sum())
            df_work = df_work.dropna(subset=[target_column]).reset_index(drop=True)
            operations.append({
                'category': 'Cleaning',
                'operation': f"Dropped {missing_target_count} rows with missing target '{target_column}' to ensure ground-truth label validity."
            })

        if len(df_work) == 0:
            return df, f"All rows were dropped because target column '{target_column}' had missing values.", None

        # 3. Automatic Filtering
        dropped_columns = []

        # A. Filter ID-like columns (excluding target)
        for col in analysis['id_like_columns']:
            if col in df_work.columns and col != target_column:
                df_work = df_work.drop(columns=[col])
                dropped_columns.append(col)
                operations.append({
                    'category': 'Filtering',
                    'operation': f"Filtered out non-predictive identifier column '{col}'."
                })

        # B. Filter constant single-value columns (excluding target)
        for col in analysis['constant_columns']:
            if col in df_work.columns and col != target_column:
                df_work = df_work.drop(columns=[col])
                dropped_columns.append(col)
                operations.append({
                    'category': 'Filtering',
                    'operation': f"Filtered out zero-variance constant column '{col}'."
                })

        # C. Filter ultra-sparse columns (> 80% nulls, excluding target)
        for col in analysis['sparse_columns']:
            if col in df_work.columns and col != target_column:
                df_work = df_work.drop(columns=[col])
                dropped_columns.append(col)
                operations.append({
                    'category': 'Filtering',
                    'operation': f"Filtered out sparse column '{col}' (>80% missing data)."
                })

        # 4. Target Isolation (Prevent Data Leakage)
        target_series = df_work[target_column].copy()
        feature_df = df_work.drop(columns=[target_column]).copy()

        # Handle Missing Values in Features
        imputed_columns = []
        for col in feature_df.columns:
            if feature_df[col].isnull().any():
                if pd.api.types.is_numeric_dtype(feature_df[col]):
                    median_val = feature_df[col].median()
                    fill_val = 0.0 if pd.isna(median_val) else median_val
                    feature_df[col] = feature_df[col].fillna(fill_val)
                    imputed_columns.append(f"{col} (Median: {fill_val:.2f})")
                else:
                    mode_series = feature_df[col].mode()
                    fill_val = mode_series.iloc[0] if len(mode_series) > 0 else 'Missing'
                    feature_df[col] = feature_df[col].fillna(fill_val)
                    imputed_columns.append(f"{col} (Mode: {fill_val})")

        if imputed_columns:
            operations.append({
                'category': 'Cleaning',
                'operation': f"Imputed missing values across {len(imputed_columns)} features using statistical Median (numeric) and Mode (categorical)."
            })

        # Outlier Handling (Soft Winsorization for extreme values beyond 3*IQR)
        clipped_cols = []
        for col in feature_df.columns:
            if pd.api.types.is_numeric_dtype(feature_df[col]):
                num_series = feature_df[col].astype(float)
                q25, q75 = num_series.quantile(0.25), num_series.quantile(0.75)
                iqr = q75 - q25
                if iqr > 0:
                    lower_bound = q25 - 3.0 * iqr
                    upper_bound = q75 + 3.0 * iqr
                    has_extremes = (num_series < lower_bound).any() or (num_series > upper_bound).any()
                    if has_extremes:
                        p01, p99 = num_series.quantile(0.01), num_series.quantile(0.99)
                        feature_df[col] = np.clip(num_series, p01, p99)
                        clipped_cols.append(col)

        if clipped_cols:
            operations.append({
                'category': 'Cleaning',
                'operation': f"Robustly softened extreme outliers in {len(clipped_cols)} features ({', '.join(clipped_cols[:3])}{'...' if len(clipped_cols) > 3 else ''}) via percentile winsorization."
            })

        # 5. Automatic Feature Preprocessing
        # A. Categorical Feature Encoding
        encoded_columns = []
        encoding_mappings = {}
        for col in feature_df.columns:
            if not pd.api.types.is_numeric_dtype(feature_df[col]):
                le = LabelEncoder()
                feature_df[col] = le.fit_transform(feature_df[col].astype(str))
                encoded_columns.append(col)
                encoding_mappings[col] = {
                    'type': 'label',
                    'original_column': col,
                    'mapping': {str(c): int(i) for i, c in enumerate(le.classes_)}
                }

        if encoded_columns:
            operations.append({
                'category': 'Preprocessing',
                'operation': f"Encoded {len(encoded_columns)} categorical features ({', '.join(encoded_columns[:4])}) to numeric labels for machine learning compatibility."
            })

        # B. Numerical Scaling / Normalization
        # Use RobustScaler if dataset had significant outliers, otherwise StandardScaler
        num_cols_to_scale = [c for c in feature_df.columns if pd.api.types.is_numeric_dtype(feature_df[c])]
        scaled_columns = []
        
        if num_cols_to_scale:
            use_robust = analysis['total_outliers'] > 0
            scaler = RobustScaler() if use_robust else StandardScaler()
            scaler_name = "RobustScaler (IQR-based)" if use_robust else "StandardScaler (Z-score)"
            
            scaled_vals = scaler.fit_transform(feature_df[num_cols_to_scale])
            for idx, c in enumerate(num_cols_to_scale):
                feature_df[c] = np.round(scaled_vals[:, idx], 4)
                scaled_columns.append(c)

            operations.append({
                'category': 'Preprocessing',
                'operation': f"Applied {scaler_name} across {len(scaled_columns)} numeric features to normalize feature variances."
            })

        # C. Target Column Preparation
        # If Regression, ensure target is float
        if problem_type == 'Regression':
            target_series = pd.to_numeric(target_series, errors='coerce').fillna(0.0).astype(float)
        else:
            # Classification: retain original clean labels (or string classes)
            target_series = target_series.astype(str)

        # 6. Recombine Features and Target
        df_transformed = pd.concat([feature_df, target_series.rename(target_column)], axis=1)

        # Final Verification
        rows_after, cols_after = df_transformed.shape
        if df_transformed.isnull().sum().sum() > 0:
            df_transformed = df_transformed.fillna(0)

        operations.append({
            'category': 'Readiness',
            'operation': f"Dataset is 100% clean, verified zero missing/infinite values, target '{target_column}' preserved. Fully ready for Model Training."
        })

        summary_report = {
            'target_column': target_column,
            'problem_type': problem_type,
            'rows_before': rows_before,
            'rows_after': rows_after,
            'cols_before': cols_before,
            'cols_after': cols_after,
            'analysis': {
                'missing_values_detected': analysis['total_missing'],
                'duplicates_detected': analysis['duplicate_rows'],
                'outliers_detected': analysis['total_outliers'],
                'numeric_features_count': len(analysis['numeric_cols']),
                'categorical_features_count': len(analysis['categorical_cols'])
            },
            'operations': operations,
            'imputed_columns': imputed_columns,
            'dropped_columns': dropped_columns,
            'encoded_columns': encoded_columns,
            'scaled_columns': scaled_columns,
            'encoding_mappings': encoding_mappings
        }

        return df_transformed, None, summary_report

    except Exception as e:
        import traceback
        traceback.print_exc()
        return df, str(e), None
