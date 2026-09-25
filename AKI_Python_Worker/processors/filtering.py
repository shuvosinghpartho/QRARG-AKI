import pandas as pd
import numpy as np


def process_filter(payload, df):
    """
    Apply filters to a dataframe.
    payload.filters: list of {column, type, ...}
      - type='numeric': {min_val, max_val}
      - type='categorical': {selected_values: [...]}
      - type='date': {from_date, to_date}
    Returns filtered df.
    """
    filters = payload.get('filters', [])
    filtered = df.copy()

    for f in filters:
        col = f.get('column')
        if not col or col not in filtered.columns:
            continue

        ftype = f.get('type', 'categorical')

        if ftype == 'numeric':
            min_val = f.get('min_val')
            max_val = f.get('max_val')
            try:
                filtered[col] = pd.to_numeric(filtered[col], errors='coerce')
                mask = pd.Series([True] * len(filtered), index=filtered.index)
                if min_val is not None:
                    mask = mask & ((filtered[col] >= float(min_val)) | filtered[col].isnull())
                if max_val is not None:
                    mask = mask & ((filtered[col] <= float(max_val)) | filtered[col].isnull())
                filtered = filtered[mask]
            except Exception as e:
                print(f"Numeric filter error for {col}: {e}")

        elif ftype == 'categorical':
            selected = f.get('selected_values', [])
            if selected:
                try:
                    col_dtype = filtered[col].dtype
                    if pd.api.types.is_numeric_dtype(col_dtype):
                        converted_selected = []
                        for val in selected:
                            try:
                                if pd.api.types.is_integer_dtype(col_dtype):
                                    converted_selected.append(int(float(val)))
                                else:
                                    converted_selected.append(float(val))
                            except:
                                converted_selected.append(val)
                        filtered = filtered[filtered[col].isin(converted_selected)]
                    else:
                        filtered = filtered[filtered[col].astype(str).isin([str(s) for s in selected])]
                except Exception as e:
                    print(f"Categorical filter fallback: {e}")
                    filtered = filtered[filtered[col].astype(str).isin([str(s) for s in selected])]

        elif ftype == 'date':
            from_date = f.get('from_date')
            to_date = f.get('to_date')
            try:
                filtered[col] = pd.to_datetime(filtered[col], errors='coerce')
                if from_date:
                    filtered = filtered[filtered[col] >= pd.to_datetime(from_date)]
                if to_date:
                    filtered = filtered[filtered[col] <= pd.to_datetime(to_date)]
            except Exception as e:
                print(f"Date filter error for {col}: {e}")

    return filtered, None


def get_column_filter_info(df):
    """
    For each column, determine filter type and bounds/unique values for the UI.
    """
    info = []
    for col in df.columns:
        col_data = df[col]

        # Check if date by name
        if col.lower() in ['date', 'order date', 'date-time', 'date_time', 'datetime']:
            try:
                converted = pd.to_datetime(col_data, errors='coerce')
                valid = converted.dropna()
                if len(valid) > 0:
                    info.append({
                        'column': col,
                        'type': 'date',
                        'min': str(valid.min().date()),
                        'max': str(valid.max().date())
                    })
                    continue
            except:
                pass

        # Numeric
        if pd.api.types.is_numeric_dtype(col_data):
            info.append({
                'column': col,
                'type': 'numeric',
                'min': float(col_data.min()) if not col_data.isna().all() else 0,
                'max': float(col_data.max()) if not col_data.isna().all() else 0
            })
        else:
            # Categorical — only if <= 100 unique values
            uniq = col_data.dropna().unique().tolist()
            if len(uniq) <= 100:
                info.append({
                    'column': col,
                    'type': 'categorical',
                    'unique_values': [str(v) for v in uniq]
                })
            # else skip

    return info
