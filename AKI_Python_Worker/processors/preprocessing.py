import pandas as pd
import numpy as np
import json


def apply_null_handling(df, column, method, manual_value=None):
    """Handle null values in numerical columns."""
    if column not in df.columns:
        return df, f"Column '{column}' not found"

    col_numeric = pd.to_numeric(df[column], errors='coerce')
    m = str(method).lower().replace(' ', '_').replace('-', '_')

    if m in ('remove', 'drop'):
        df = df.dropna(subset=[column])
    elif m == 'mean':
        df[column] = col_numeric.fillna(col_numeric.mean())
    elif m == 'median':
        df[column] = col_numeric.fillna(col_numeric.median())
    elif m == 'mode':
        mode_series = col_numeric.mode()
        if len(mode_series) > 0:
            df[column] = col_numeric.fillna(mode_series.iloc[0])
    elif m in ('forward_fill', 'ffill'):
        df[column] = df[column].ffill()
    elif m in ('backward_fill', 'bfill'):
        df[column] = df[column].bfill()
    elif m in ('interpolation', 'interpolate'):
        df[column] = col_numeric.interpolate()
    elif m in ('manual_fill', 'manual_filling'):
        if manual_value is not None and str(manual_value) != '':
            df[column] = col_numeric.fillna(float(manual_value))
    elif m in ('random_fill', 'random_filling'):
        min_val, max_val = col_numeric.min(), col_numeric.max()
        if pd.notnull(min_val) and pd.notnull(max_val) and min_val != max_val:
            df[column] = col_numeric.apply(
                lambda x: np.random.uniform(min_val, max_val) if pd.isnull(x) else x
            )
        else:
            df[column] = col_numeric.fillna(0)

    return df, None


def apply_null_handling_categorical(df, column, fill_value='mode'):
    """Fill null values in categorical columns."""
    if column not in df.columns:
        return df, f"Column '{column}' not found"
    
    strat = str(fill_value).lower()
    if strat in ('drop', 'drop_rows', 'remove'):
        df = df.dropna(subset=[column])
    elif strat in ('mode', 'most_frequent'):
        modes = df[column].mode()
        val = modes.iloc[0] if len(modes) > 0 else 'Unknown'
        df[column] = df[column].fillna(val)
    else:
        df[column] = df[column].fillna(fill_value)
    return df, None


def apply_encoding(df, method, columns, target_column=None):
    """Apply various encoding methods and return mapping info."""
    from sklearn.preprocessing import OrdinalEncoder, OneHotEncoder, LabelEncoder, TargetEncoder
    encoding_mappings = {}

    if isinstance(columns, str):
        columns = [columns]
    columns = [c for c in columns if c in df.columns]
    if not columns:
        return df, "No valid columns provided for encoding", {}

    m = str(method).lower().replace(' ', '_').replace('-', '_')

    try:
        if m in ('onehot', 'one_hot', 'one_hot_encoding'):
            encoder = OneHotEncoder(sparse_output=False, drop='first', handle_unknown='ignore')
            encoded = encoder.fit_transform(df[columns])
            encoded_names = [f"onehot_{n}" for n in encoder.get_feature_names_out(columns)]
            encoded_df = pd.DataFrame(encoded, columns=encoded_names, index=df.index)
            df = pd.concat([df, encoded_df], axis=1)
            for i, col in enumerate(columns):
                cats = encoder.categories_[i]
                encoding_mappings[f'onehot_{col}'] = {
                    'type': 'onehot', 'original_column': col,
                    'categories': cats.tolist()
                }

        elif m in ('ordinal', 'ordinal_encoding'):
            encoder = OrdinalEncoder()
            for col in columns:
                df[f'ordinal_{col}'] = encoder.fit_transform(df[[col]])
                encoding_mappings[f'ordinal_{col}'] = {
                    'type': 'ordinal', 'original_column': col,
                    'mapping': {cat: i for i, cat in enumerate(encoder.categories_[0])}
                }

        elif m in ('label', 'label_encoding'):
            for col in columns:
                le = LabelEncoder()
                df[f'label_{col}'] = le.fit_transform(df[col].astype(str))
                encoding_mappings[f'label_{col}'] = {
                    'type': 'label', 'original_column': col,
                    'mapping': {c: i for i, c in enumerate(le.classes_)}
                }

        elif m in ('target', 'target_encoding'):
            if not target_column:
                candidates = [c for c in df.columns if c not in columns]
                if candidates:
                    target_column = candidates[-1]
                else:
                    return df, "Target column required for Target Encoding", {}
            y = df[target_column]
            if not pd.api.types.is_numeric_dtype(y):
                y = LabelEncoder().fit_transform(y.astype(str))
            
            for col in columns:
                try:
                    class_counts = pd.Series(y).value_counts()
                    min_class_count = class_counts.min() if len(class_counts) > 0 else 0
                    
                    if min_class_count >= 2:
                        cv_val = min(5, min_class_count)
                        encoder = TargetEncoder(cv=cv_val)
                    else:
                        raise ValueError("Not enough class members for cross-validation")
                        
                    encoded = encoder.fit_transform(df[[col]], y)
                    df[f'target_{col}'] = encoded.ravel()
                    encoding_mappings[f'target_{col}'] = {'type': 'target', 'original_column': col}
                except Exception:
                    means = pd.Series(y).groupby(df[col]).mean()
                    global_mean = pd.Series(y).mean()
                    df[f'target_{col}'] = df[col].map(means).fillna(global_mean)
                    encoding_mappings[f'target_{col}'] = {
                        'type': 'target',
                        'original_column': col,
                        'mapping': {str(k): float(v) for k, v in means.to_dict().items()},
                        'fallback': True
                    }

        elif m in ('binary', 'binary_encoding'):
            for col in columns:
                unique_vals = df[col].unique()
                num_bits = max(1, len(bin(len(unique_vals) - 1)[2:]))
                binary_map = {v: format(i, f'0{num_bits}b') for i, v in enumerate(unique_vals)}
                df[f'binary_{col}'] = df[col].map(binary_map).apply(lambda x: int(x, 2) if x else 0)
                encoding_mappings[f'binary_{col}'] = {'type': 'binary', 'original_column': col, 'mapping': {str(k): v for k, v in binary_map.items()}}

        elif m in ('frequency', 'frequency_encoding'):
            for col in columns:
                freq_map = df[col].value_counts().to_dict()
                df[f'frequency_{col}'] = df[col].map(freq_map)
                encoding_mappings[f'frequency_{col}'] = {'type': 'frequency', 'original_column': col, 'mapping': {str(k): v for k, v in freq_map.items()}}
        else:
            return df, f"Unknown encoding method: {method}", {}

        return df, None, encoding_mappings
    except Exception as e:
        return df, str(e), {}


def apply_normalization(df, columns, method, custom_min=None, custom_max=None):
    """Normalize numeric column(s)."""
    if isinstance(columns, str):
        columns = [columns]
    valid_cols = [c for c in columns if c in df.columns]
    if not valid_cols:
        return df, "No valid columns provided for normalization"

    m = str(method).lower().replace(' ', '_').replace('-', '_')

    for col in valid_cols:
        data = pd.to_numeric(df[col], errors='coerce')
        clean_data = data.dropna()
        if len(clean_data) == 0:
            continue

        new_col_name = f"{col}_normalized"

        if m in ('standard', 'standardisation', 'standard_scaler'):
            mean, std = clean_data.mean(), clean_data.std()
            std_val = std if std != 0 and not np.isnan(std) else 1
            df[new_col_name] = (data - mean) / std_val
        elif m in ('minmax', 'unity_based', 'min_max'):
            dmin, dmax = clean_data.min(), clean_data.max()
            rng = dmax - dmin if dmax != dmin else 1
            df[new_col_name] = (data - dmin) / rng
        elif m in ('robust', 'robust_scaler'):
            q25, q75 = clean_data.quantile(0.25), clean_data.quantile(0.75)
            iqr = q75 - q25 if q75 != q25 else 1
            df[new_col_name] = (data - clean_data.median()) / iqr
        elif m in ('log', 'log_transform'):
            df[new_col_name] = np.log1p(np.maximum(data.fillna(0), 0))
        elif m in ('mean_norm', 'mean_normalization'):
            mean, dmin, dmax = clean_data.mean(), clean_data.min(), clean_data.max()
            rng = dmax - dmin if dmax != dmin else 1
            df[new_col_name] = (data - mean) / rng
        elif m == 'custom_norm':
            cmin = float(custom_min or 0)
            cmax = float(custom_max or 1)
            dmin, dmax = clean_data.min(), clean_data.max()
            rng = dmax - dmin if dmax != dmin else 1
            df[new_col_name] = cmin + ((data - dmin) * (cmax - cmin)) / rng
        else:
            df[new_col_name] = (data - clean_data.mean()) / (clean_data.std() or 1)

    return df, None


def detect_and_handle_outliers(df, column, group_column=None, detection_method='IQR', handling_method='Cap the Outlier'):
    """Detect outliers using IQR, Zscore or Isolation Forest, then handle them."""
    if column not in df.columns:
        return df, f"Column '{column}' not found"

    col_numeric = pd.to_numeric(df[column], errors='coerce')
    dm = str(detection_method).lower()

    if dm in ('isolation', 'isolation_forest'):
        from sklearn.ensemble import IsolationForest
        clean_idx = col_numeric.dropna().index
        if len(clean_idx) > 5:
            iso = IsolationForest(contamination=0.05, random_state=42)
            preds = iso.fit_predict(col_numeric.loc[clean_idx].values.reshape(-1, 1))
            outlier_idx = clean_idx[preds == -1]
            if handling_method == 'Remove the Outlier':
                df.drop(index=outlier_idx, inplace=True)
            elif handling_method == 'Mean Value Imputation':
                df.loc[outlier_idx, column] = col_numeric.mean()
            else:
                df.loc[outlier_idx, column] = col_numeric.median()
        return df, None

    def get_bounds(series):
        if dm in ('iqr', 'iqr_method'):
            Q1, Q3 = series.quantile(0.25), series.quantile(0.75)
            IQR = Q3 - Q1
            return Q1 - 1.5 * IQR, Q3 + 1.5 * IQR
        else:
            mean, std = series.mean(), series.std()
            threshold = 3
            return mean - threshold * std, mean + threshold * std

    if group_column and group_column in df.columns and group_column != 'None':
        for group_name, group_df in df.groupby(group_column):
            col_data = pd.to_numeric(group_df[column], errors='coerce')
            lb, ub = get_bounds(col_data)
            mask = df[group_column] == group_name
            _apply_handling(df, mask, column, lb, ub, handling_method)
    else:
        lb, ub = get_bounds(col_numeric)
        mask = pd.Series([True] * len(df), index=df.index)
        _apply_handling(df, mask, column, lb, ub, handling_method)

    return df, None


def _apply_handling(df, mask, column, lb, ub, method):
    col_data = pd.to_numeric(df.loc[mask, column], errors='coerce')
    outlier_mask = mask & ((pd.to_numeric(df[column], errors='coerce') < lb) | (pd.to_numeric(df[column], errors='coerce') > ub))

    if method == 'Cap the Outlier':
        df.loc[mask, column] = col_data.clip(lb, ub)
    elif method == 'Remove the Outlier':
        df.drop(index=df[outlier_mask].index, inplace=True)
    elif method == 'Median Value Imputation':
        median = col_data.median()
        df.loc[outlier_mask, column] = median
    elif method == 'Mean Value Imputation':
        mean = col_data.mean()
        df.loc[outlier_mask, column] = mean
    else:
        df.loc[mask, column] = col_data.clip(lb, ub)


def apply_smote(df, target_column, sampling_strategy='auto'):
    """Apply SMOTE to handle imbalanced target classes."""
    if target_column not in df.columns:
        return df, f"Target column '{target_column}' not found"

    df = df.dropna(subset=[target_column]).copy()
    if len(df) == 0:
        return df, "Dataset is empty after dropping missing target values"

    y = df[target_column]
    if y.nunique() < 2:
        return df, f"Target column '{target_column}' must have at least 2 unique classes for SMOTE"

    counts = y.value_counts()
    min_count = counts.min()
    if min_count < 2:
        return df, f"Minority class '{counts.idxmin()}' only has {min_count} sample(s). Need at least 2 samples for SMOTE"

    X = df.drop(columns=[target_column])
    X_num = X.copy()
    cat_mappings = {}

    for c in X.columns:
        if not pd.api.types.is_numeric_dtype(X_num[c]):
            codes, uniques = pd.factorize(X_num[c])
            X_num[c] = codes
            cat_mappings[c] = uniques
        else:
            med = pd.to_numeric(X_num[c], errors='coerce').median()
            X_num[c] = pd.to_numeric(X_num[c], errors='coerce').fillna(med if pd.notnull(med) else 0)

    try:
        from imblearn.over_sampling import SMOTE, RandomOverSampler
        k_neighbors = max(1, min(5, min_count - 1))
        strategy = sampling_strategy if sampling_strategy in ('auto', 'minority', 'not_majority') else 'auto'
        try:
            sm = SMOTE(sampling_strategy=strategy, k_neighbors=k_neighbors, random_state=42)
            X_res, y_res = sm.fit_resample(X_num, y)
        except Exception:
            ros = RandomOverSampler(sampling_strategy=strategy, random_state=42)
            X_res, y_res = ros.fit_resample(X_num, y)

        X_res_df = pd.DataFrame(X_res, columns=X.columns)
        for c, uniques in cat_mappings.items():
            codes = np.clip(np.round(X_res_df[c]).astype(int), 0, len(uniques) - 1)
            X_res_df[c] = [uniques[idx] for idx in codes]

        y_res_s = pd.Series(y_res, name=target_column, index=X_res_df.index)
        df_res = pd.concat([X_res_df, y_res_s], axis=1)
        return df_res, None
    except Exception as e:
        return df, f"SMOTE error: {str(e)}"


def apply_formula_column(df, new_column, formula):
    """Create a new column using a mathematical formula."""
    if not new_column or not formula:
        return df, "Both new_column name and formula are required"
    try:
        clean_formula = formula.replace('power(', 'pow(')
        try:
            result = df.eval(clean_formula)
        except Exception:
            local_vars = {c: pd.to_numeric(df[c], errors='coerce') for c in df.columns}
            local_vars['np'] = np
            local_vars['pd'] = pd
            local_vars['mean'] = lambda c: df[c].mean() if c in df else np.mean(c)
            local_vars['std'] = lambda c: df[c].std() if c in df else np.std(c)
            local_vars['pow'] = np.power
            local_vars['power'] = np.power
            result = eval(formula, {"__builtins__": {}}, local_vars)
        df[new_column] = result
        return df, None
    except Exception as e:
        return df, f"Formula evaluation error: {str(e)}"


def apply_feature_engineering(df, feature_type, columns):
    """Generate engineered features (polynomial, interaction, binning, scaling)."""
    if isinstance(columns, str):
        columns = [columns]
    valid_cols = [c for c in columns if c in df.columns]
    if not valid_cols:
        return df, "No valid columns provided for feature engineering"

    ft = str(feature_type).lower()
    try:
        if ft in ('polynomial', 'poly'):
            for col in valid_cols:
                vals = pd.to_numeric(df[col], errors='coerce')
                df[f"{col}_sq"] = vals ** 2
                df[f"{col}_cube"] = vals ** 3
        elif ft in ('interaction', 'multiply'):
            if len(valid_cols) < 2:
                return df, "Interaction features require at least 2 columns"
            for i in range(len(valid_cols)):
                for j in range(i + 1, len(valid_cols)):
                    c1, c2 = valid_cols[i], valid_cols[j]
                    df[f"{c1}_x_{c2}"] = pd.to_numeric(df[c1], errors='coerce') * pd.to_numeric(df[c2], errors='coerce')
        elif ft in ('binning', 'bin'):
            for col in valid_cols:
                vals = pd.to_numeric(df[col], errors='coerce')
                try:
                    df[f"{col}_binned"] = pd.qcut(vals, q=4, labels=['Low', 'Medium', 'High', 'Very High'], duplicates='drop')
                except Exception:
                    df[f"{col}_binned"] = pd.cut(vals, bins=4, labels=['Low', 'Medium', 'High', 'Very High'])
        elif ft in ('scaling', 'scale'):
            for col in valid_cols:
                vals = pd.to_numeric(df[col], errors='coerce')
                dmin, dmax = vals.min(), vals.max()
                rng = dmax - dmin if dmax != dmin else 1
                df[f"{col}_scaled"] = (vals - dmin) / rng
        else:
            return df, f"Unknown feature type: {feature_type}"
        return df, None
    except Exception as e:
        return df, f"Feature engineering error: {str(e)}"


def get_visualization_data(df, viz_type, params):
    """Return Chart.js-compatible data for various visualizations."""
    try:
        if viz_type == 'heatmap':
            corr = df.corr(numeric_only=True)
            return {
                'type': 'heatmap',
                'columns': corr.columns.tolist(),
                'data': corr.values.round(3).tolist()
            }

        elif viz_type == 'histogram':
            col = params.get('x')
            if not col or col not in df.columns:
                return None
            col_data = pd.to_numeric(df[col], errors='coerce').dropna()
            counts, edges = np.histogram(col_data, bins=20)
            labels = [f"{edges[i]:.2f}" for i in range(len(edges) - 1)]
            return {
                'type': 'bar',
                'labels': labels,
                'datasets': [{'label': col, 'data': counts.tolist(), 'backgroundColor': 'rgba(0, 212, 255, 0.7)'}]
            }

        elif viz_type == 'boxplot':
            col = params.get('y')
            if not col or col not in df.columns:
                return None
            col_data = pd.to_numeric(df[col], errors='coerce').dropna()
            q1, median, q3 = col_data.quantile(0.25), col_data.median(), col_data.quantile(0.75)
            iqr = q3 - q1
            lb, ub = q1 - 1.5 * iqr, q3 + 1.5 * iqr
            return {
                'type': 'boxplot',
                'column': col,
                'stats': {'min': float(col_data.min()), 'q1': float(q1), 'median': float(median), 'q3': float(q3), 'max': float(col_data.max())},
                'outliers': col_data[(col_data < lb) | (col_data > ub)].tolist()
            }

        elif viz_type == 'scatter':
            x_col = params.get('x')
            y_col = params.get('y')
            if not x_col or not y_col:
                return None
            sample = df[[x_col, y_col]].dropna().head(500)
            return {
                'type': 'scatter',
                'datasets': [{
                    'label': f'{x_col} vs {y_col}',
                    'data': [{'x': float(r[x_col]), 'y': float(r[y_col])} for _, r in sample.iterrows()],
                    'backgroundColor': 'rgba(0, 212, 255, 0.5)'
                }]
            }

        elif viz_type == 'pie':
            col = params.get('categorical_column')
            if not col or col not in df.columns:
                return None
            counts = df[col].value_counts().head(20)
            return {
                'type': 'pie',
                'labels': counts.index.tolist(),
                'datasets': [{'data': counts.values.tolist()}]
            }

        elif viz_type == 'distribution':
            col = params.get('column')
            if not col or col not in df.columns:
                return None
            col_data = pd.to_numeric(df[col], errors='coerce').dropna()
            z_scores = ((col_data - col_data.mean()) / col_data.std()).round(2)
            counts, edges = np.histogram(z_scores, bins=30)
            return {
                'type': 'bar',
                'labels': [f"{edges[i]:.2f}" for i in range(len(edges) - 1)],
                'datasets': [{'label': f'Z-score of {col}', 'data': counts.tolist(), 'backgroundColor': 'rgba(213, 150, 255, 0.7)'}]
            }

    except Exception as e:
        print(f"Visualization error: {e}")
        return None

    return None


def process_preprocess(payload, df):
    """Main preprocessing dispatcher."""
    action = payload.get('action')

    if action in ('null_handle', 'handle_null'):
        return apply_null_handling(
            df,
            payload.get('column'),
            payload.get('method') or payload.get('strategy', 'mean'),
            payload.get('manual_value')
        )
    elif action in ('null_handle_categorical', 'handle_null_categorical'):
        fill = payload.get('fill_value') if payload.get('fill_value') is not None else payload.get('strategy', 'mode')
        return apply_null_handling_categorical(df, payload.get('column'), fill)
    elif action in ('encode', 'encoding'):
        cols = payload.get('columns') or ([payload.get('column')] if payload.get('column') else [])
        m = payload.get('method') or payload.get('encoding_type') or payload.get('type', 'onehot')
        return apply_encoding(df, m, cols, payload.get('target_column'))
    elif action in ('normalize', 'normalization'):
        cols = payload.get('columns') or ([payload.get('column')] if payload.get('column') else [])
        m = payload.get('method') or payload.get('scaler_type') or payload.get('type', 'standard')
        return apply_normalization(df, cols, m, payload.get('custom_min'), payload.get('custom_max'))
    elif action in ('outlier', 'detect_outliers', 'outlier_detection'):
        det_m = payload.get('detection_method') or payload.get('method', 'IQR')
        hand_m = payload.get('handling_method', 'Cap the Outlier')
        return detect_and_handle_outliers(
            df,
            payload.get('column'),
            payload.get('group_column'),
            det_m,
            hand_m
        )
    elif action == 'smote':
        strat = payload.get('sampling_strategy', 'auto')
        return apply_smote(df, payload.get('target_column'), strat)
    elif action in ('create_formula_column', 'formula_column'):
        return apply_formula_column(df, payload.get('new_column'), payload.get('formula'))
    elif action == 'feature_engineering':
        return apply_feature_engineering(
            df,
            payload.get('feature_type') or payload.get('type'),
            payload.get('columns', [])
        )
    elif action == 'rename_column':
        from processors.cleaning import rename_column
        return rename_column(df, payload.get('column'), payload.get('new_name'))
    elif action in ('drop_columns', 'drop_column'):
        from processors.cleaning import drop_columns
        cols = payload.get('columns') or ([payload.get('column')] if payload.get('column') else [])
        return drop_columns(df, cols)
    elif action == 'visualize':
        viz_data = get_visualization_data(df, payload.get('viz_type'), payload)
        return df, None, viz_data
    else:
        return df, f"Unknown action: {action}"
