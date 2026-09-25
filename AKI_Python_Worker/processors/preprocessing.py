import pandas as pd
import numpy as np
import json


def apply_null_handling(df, column, method, manual_value=None):
    """Handle null values in numerical columns."""
    if column not in df.columns:
        return df, f"Column '{column}' not found"

    col_data = df[[column]]
    try:
        col_data = col_data.apply(pd.to_numeric, errors='coerce')
    except:
        pass

    if method == 'Remove':
        df = df.dropna(subset=[column])
    elif method == 'Mean':
        df[column] = pd.to_numeric(df[column], errors='coerce').fillna(
            pd.to_numeric(df[column], errors='coerce').mean()
        )
    elif method == 'Median':
        df[column] = pd.to_numeric(df[column], errors='coerce').fillna(
            pd.to_numeric(df[column], errors='coerce').median()
        )
    elif method == 'Mode':
        mode_series = pd.to_numeric(df[column], errors='coerce').mode()
        if len(mode_series) > 0:
            df[column] = pd.to_numeric(df[column], errors='coerce').fillna(mode_series.iloc[0])
    elif method == 'Forward Fill':
        df[column] = df[column].ffill()
    elif method == 'Backward Fill':
        df[column] = df[column].bfill()
    elif method == 'Interpolation':
        df[column] = pd.to_numeric(df[column], errors='coerce').interpolate()
    elif method == 'Manual Filling':
        if manual_value is not None:
            df[column] = pd.to_numeric(df[column], errors='coerce').fillna(float(manual_value))
    elif method == 'Random Filling':
        num_col = pd.to_numeric(df[column], errors='coerce')
        min_val, max_val = num_col.min(), num_col.max()
        df[column] = num_col.apply(
            lambda x: np.random.uniform(min_val, max_val) if pd.isnull(x) else x
        )

    return df, None


def apply_null_handling_categorical(df, column, fill_value):
    """Fill null values in categorical columns."""
    if column not in df.columns:
        return df, f"Column '{column}' not found"
    df[column] = df[column].fillna(fill_value)
    return df, None


def apply_encoding(df, method, columns, target_column=None):
    """Apply various encoding methods and return mapping info."""
    from sklearn.preprocessing import OrdinalEncoder, OneHotEncoder, LabelEncoder, TargetEncoder
    encoding_mappings = {}

    try:
        if method == 'One-hot Encoding':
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

        elif method == 'Ordinal Encoding':
            encoder = OrdinalEncoder()
            for col in columns:
                df[f'ordinal_{col}'] = encoder.fit_transform(df[[col]])
                encoding_mappings[f'ordinal_{col}'] = {
                    'type': 'ordinal', 'original_column': col,
                    'mapping': {cat: i for i, cat in enumerate(encoder.categories_[0])}
                }

        elif method == 'Label Encoding':
            for col in columns:
                le = LabelEncoder()
                df[f'label_{col}'] = le.fit_transform(df[col].astype(str))
                encoding_mappings[f'label_{col}'] = {
                    'type': 'label', 'original_column': col,
                    'mapping': {c: i for i, c in enumerate(le.classes_)}
                }

        elif method == 'Target Encoding':
            if not target_column:
                return df, "Target column required for Target Encoding", {}
            y = df[target_column]
            if not pd.api.types.is_numeric_dtype(y):
                from sklearn.preprocessing import LabelEncoder
                y = LabelEncoder().fit_transform(y.astype(str))
            
            for col in columns:
                try:
                    # Try using scikit-learn's TargetEncoder with CV (default 5-fold)
                    # We can try to dynamically adjust cv if dataset is small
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
                except Exception as e:
                    # Fallback to simple mean target encoding
                    means = pd.Series(y).groupby(df[col]).mean()
                    global_mean = pd.Series(y).mean()
                    df[f'target_{col}'] = df[col].map(means).fillna(global_mean)
                    encoding_mappings[f'target_{col}'] = {
                        'type': 'target',
                        'original_column': col,
                        'mapping': {str(k): float(v) for k, v in means.to_dict().items()},
                        'fallback': True
                    }

        elif method == 'Binary Encoding':
            for col in columns:
                unique_vals = df[col].unique()
                num_bits = max(1, len(bin(len(unique_vals) - 1)[2:]))
                binary_map = {v: format(i, f'0{num_bits}b') for i, v in enumerate(unique_vals)}
                df[f'binary_{col}'] = df[col].map(binary_map).apply(lambda x: int(x, 2) if x else 0)
                encoding_mappings[f'binary_{col}'] = {'type': 'binary', 'original_column': col, 'mapping': {str(k): v for k, v in binary_map.items()}}

        elif method == 'Frequency Encoding':
            for col in columns:
                freq_map = df[col].value_counts().to_dict()
                df[f'frequency_{col}'] = df[col].map(freq_map)
                encoding_mappings[f'frequency_{col}'] = {'type': 'frequency', 'original_column': col, 'mapping': {str(k): v for k, v in freq_map.items()}}

        return df, None, encoding_mappings
    except Exception as e:
        return df, str(e), {}


def apply_normalization(df, column, method, custom_min=None, custom_max=None):
    """Normalize a numeric column."""
    if column not in df.columns:
        return df, f"Column '{column}' not found"

    data = pd.to_numeric(df[column], errors='coerce').dropna()
    if len(data) == 0:
        return df, "No numeric values in column"

    new_col_name = f"{column}_normalized"

    if method == 'unity_based':
        dmin, dmax = data.min(), data.max()
        normalized = (pd.to_numeric(df[column], errors='coerce') - dmin) / (dmax - dmin)
    elif method == 'standardisation':
        mean, std = data.mean(), data.std()
        normalized = (pd.to_numeric(df[column], errors='coerce') - mean) / std
    elif method == 'mean_norm':
        mean, dmin, dmax = data.mean(), data.min(), data.max()
        normalized = (pd.to_numeric(df[column], errors='coerce') - mean) / (dmax - dmin)
    elif method == 'custom_norm':
        if custom_min is None or custom_max is None:
            return df, "custom_min and custom_max required"
        dmin, dmax = data.min(), data.max()
        col_numeric = pd.to_numeric(df[column], errors='coerce')
        normalized = float(custom_min) + ((col_numeric - dmin) * (float(custom_max) - float(custom_min))) / (dmax - dmin)
    else:
        return df, f"Unknown normalization method: {method}"

    df[new_col_name] = normalized
    return df, None


def detect_and_handle_outliers(df, column, group_column, detection_method, handling_method):
    """Detect outliers using IQR or Zscore, then handle them."""
    if column not in df.columns:
        return df, f"Column '{column}' not found"

    col_numeric = pd.to_numeric(df[column], errors='coerce')

    def get_bounds(series):
        if detection_method == 'IQR':
            Q1, Q3 = series.quantile(0.25), series.quantile(0.75)
            IQR = Q3 - Q1
            return Q1 - 1.5 * IQR, Q3 + 1.5 * IQR
        elif detection_method == 'Zscore':
            mean, std = series.mean(), series.std()
            threshold = 3
            return mean - threshold * std, mean + threshold * std
        return None, None

    if group_column and group_column in df.columns:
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

    if action == 'null_handle':
        return apply_null_handling(df, payload.get('column'), payload.get('method'), payload.get('manual_value'))
    elif action == 'null_handle_categorical':
        return apply_null_handling_categorical(df, payload.get('column'), payload.get('fill_value', ''))
    elif action == 'encode':
        result = apply_encoding(df, payload.get('method'), payload.get('columns', []), payload.get('target_column'))
        return result  # returns (df, error, mappings) tuple
    elif action == 'normalize':
        return apply_normalization(df, payload.get('column'), payload.get('method'), payload.get('custom_min'), payload.get('custom_max'))
    elif action == 'outlier':
        return detect_and_handle_outliers(df, payload.get('column'), payload.get('group_column'), payload.get('detection_method', 'IQR'), payload.get('handling_method', 'Cap the Outlier'))
    elif action == 'rename_column':
        from processors.cleaning import rename_column
        return rename_column(df, payload.get('column'), payload.get('new_name'))
    elif action == 'drop_columns':
        from processors.cleaning import drop_columns
        return drop_columns(df, payload.get('columns', []))
    elif action == 'visualize':
        viz_data = get_visualization_data(df, payload.get('viz_type'), payload)
        return df, None, viz_data
    else:
        return df, f"Unknown action: {action}"
