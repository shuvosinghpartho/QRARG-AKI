import pandas as pd
import numpy as np
import re


def apply_cleaning(df, column, target_class, chars_to_remove):
    """Remove specific characters from a column, optionally for a specific class."""
    if not column or column not in df.columns:
        return df, "Column not found"

    if chars_to_remove:
        pattern = '[' + re.escape(''.join(chars_to_remove)) + ']'
        if target_class and target_class != 'ALL':
            mask = df[column] == target_class
            df.loc[mask, column] = df.loc[mask, column].apply(
                lambda x: re.sub(pattern, '', str(x)) if pd.notna(x) else x
            )
        else:
            df[column] = df[column].apply(
                lambda x: re.sub(pattern, '', str(x)) if pd.notna(x) else x
            )
    return df, None


def replace_value(df, column, old_values, new_value):
    """Replace one or more values in a column with a new value."""
    if column not in df.columns:
        return df, "Column not found"
    if isinstance(old_values, list):
        df[column] = df[column].replace(old_values, new_value)
    else:
        df[column] = df[column].replace(old_values, new_value)
    return df, None


def convert_alphanumeric_to_int(df, column):
    """Strip non-numeric chars and convert to int/float."""
    if column not in df.columns:
        return df, "Column not found"
    df[column] = pd.to_numeric(
        df[column].replace('', np.nan).astype(str).str.replace(r'[^\d.-]', '', regex=True),
        errors='coerce'
    )
    return df, None


def convert_to_right_type(df, column):
    """Auto-detect and convert object/string column to numeric if possible."""
    if column not in df.columns:
        return df, "Column not found"
    if not pd.api.types.is_numeric_dtype(df[column]):
        non_null = df[column].dropna()
        if len(non_null) > 0:
            is_numeric = non_null.apply(lambda x: isinstance(x, (int, float)) or (isinstance(x, str) and x.replace('.', '', 1).lstrip('-').isdigit()))
            if is_numeric.all():
                has_dot = non_null.apply(lambda x: isinstance(x, float) or (isinstance(x, str) and '.' in x)).any()
                if has_dot:
                    df[column] = df[column].astype(float)
                else:
                    df[column] = df[column].astype(int)
            else:
                df[column] = pd.to_numeric(df[column], errors='coerce')
    return df, None


def rename_column(df, old_name, new_name):
    """Rename a column."""
    if old_name not in df.columns:
        return df, f"Column '{old_name}' not found"
    df = df.rename(columns={old_name: new_name})
    return df, None


def drop_columns(df, columns):
    """Drop one or more columns."""
    existing = [c for c in columns if c in df.columns]
    if not existing:
        return df, "No valid columns to drop"
    df = df.drop(columns=existing)
    return df, None


def get_unique_chars(df, column, class_value=None):
    """Get unique characters in a column (optionally filtered by class)."""
    if column not in df.columns:
        return []
    if class_value:
        filtered = df[df[column] == class_value][column].astype(str)
    else:
        filtered = df[column].astype(str)
    chars = sorted(set(''.join(filtered)))
    return chars


def process_clean(payload, df):
    """Main cleaning dispatcher based on action type."""
    action = payload.get('action')
    column = payload.get('column', '')

    if action == 'clean_chars':
        return apply_cleaning(df, column, payload.get('target_class'), payload.get('chars_to_remove', []))
    elif action == 'replace_value':
        return replace_value(df, column, payload.get('old_values', []), payload.get('new_value', ''))
    elif action == 'convert_alphanumeric':
        return convert_alphanumeric_to_int(df, column)
    elif action == 'convert_type':
        return convert_to_right_type(df, column)
    elif action == 'rename_column':
        return rename_column(df, column, payload.get('new_name', ''))
    elif action == 'drop_columns':
        return drop_columns(df, payload.get('columns', []))
    elif action == 'get_unique_chars':
        chars = get_unique_chars(df, column, payload.get('class_value'))
        return df, None, chars
    else:
        return df, f"Unknown action: {action}"
