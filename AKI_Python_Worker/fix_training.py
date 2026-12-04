import os
path = "processors/training.py"

with open(path, "r", encoding="utf-8") as f:
    content = f.read()

old_preprocessing = """    # Auto-encode non-numeric feature columns
    from sklearn.preprocessing import LabelEncoder
    for col in selected_features:
        if col in df_model.columns and (df_model[col].dtype == 'object' or not pd.api.types.is_numeric_dtype(df_model[col])):
            le = LabelEncoder()
            df_model[col] = le.fit_transform(df_model[col].fillna('__missing__').astype(str))
    
    # Convert target to numeric and drop any rows where target is invalid / NaN
    df_model[target_column] = pd.to_numeric(df_model[target_column], errors='coerce')
    df_model = df_model.dropna(subset=[target_column])

    # Convert all feature columns to numeric and fill remaining NaNs with median/0
    for col in selected_features:
        if col in df_model.columns:
            df_model[col] = pd.to_numeric(df_model[col], errors='coerce')
            if df_model[col].isnull().any():
                median_val = df_model[col].median()
                df_model[col] = df_model[col].fillna(0 if pd.isna(median_val) else median_val)

    X = df_model[selected_features].astype(float)
    y = df_model[target_column].astype(float)"""


new_preprocessing = """    # Convert target to numeric and drop any rows where target is invalid / NaN
    df_model[target_column] = pd.to_numeric(df_model[target_column], errors='coerce')
    df_model = df_model.dropna(subset=[target_column])

    X_raw = df_model[selected_features].copy()
    y = df_model[target_column].astype(float)

    # One-Hot Encode non-numeric (categorical) features correctly for regression
    cat_cols = [col for col in X_raw.columns if X_raw[col].dtype == 'object' or not pd.api.types.is_numeric_dtype(X_raw[col])]
    if cat_cols:
        X_raw = pd.get_dummies(X_raw, columns=cat_cols, drop_first=True)
        
    # Convert all to float and fill remaining NaNs with median (or 0)
    for col in X_raw.columns:
        X_raw[col] = pd.to_numeric(X_raw[col], errors='coerce')
        if X_raw[col].isnull().any():
            median_val = X_raw[col].median()
            X_raw[col] = X_raw[col].fillna(0 if pd.isna(median_val) else median_val)
    
    X = X_raw.astype(float)"""

content = content.replace(old_preprocessing, new_preprocessing)

old_training_loop = """    for model_name, params in selected_models.items():
        model = init_reg_model(model_name, params)
        if model is None:
            results[model_name] = {'error': f"Unknown model: {model_name}"}
            continue
        try:
            model.fit(X_train, y_train)"""

new_training_loop = """    for model_name, params in selected_models.items():
        model = init_reg_model(model_name, params)
        if model is None:
            results[model_name] = {'error': f"Unknown model: {model_name}"}
            continue
        try:
            # Wrap models sensitive to target scale so they can handle arbitrary target ranges flawlessly
            if model_name in ('Support Vector', 'SVR', 'SVM', 'Neural Network', 'Ridge', 'Ridge Regression', 'Linear Regression', 'Logistic Regression', 'KNN'):
                from sklearn.compose import TransformedTargetRegressor
                from sklearn.preprocessing import StandardScaler
                model = TransformedTargetRegressor(regressor=model, transformer=StandardScaler())
                
            model.fit(X_train, y_train)"""

content = content.replace(old_training_loop, new_training_loop)

# Fix for save_model_for_deployment LabelEncoder regression issue
old_save_deploy = """        # Encode non-numeric columns for both Classification and Regression
        for col in selected_features:
            if col in X.columns and (X[col].dtype == 'object' or not pd.api.types.is_numeric_dtype(X[col])):
                le = LabelEncoder()
                X[col] = le.fit_transform(X[col].fillna('__missing__').astype(str))
                label_encoders[col] = le"""

new_save_deploy = """        # Encode non-numeric columns for Classification
        if problem_type == 'Classification':
            for col in selected_features:
                if col in X.columns and (X[col].dtype == 'object' or not pd.api.types.is_numeric_dtype(X[col])):
                    le = LabelEncoder()
                    X[col] = le.fit_transform(X[col].fillna('__missing__').astype(str))
                    label_encoders[col] = le
        else:
            cat_cols = [col for col in X.columns if X[col].dtype == 'object' or not pd.api.types.is_numeric_dtype(X[col])]
            if cat_cols:
                X = pd.get_dummies(X, columns=cat_cols, drop_first=True)
                selected_features = list(X.columns)"""

content = content.replace(old_save_deploy, new_save_deploy)

old_ttr_deploy = """            model = init_reg_model(model_name, params)
            if not model:
                return None, f"Unknown regression model: {model_name}"
            model.fit(X, y)"""

new_ttr_deploy = """            model = init_reg_model(model_name, params)
            if not model:
                return None, f"Unknown regression model: {model_name}"
                
            if model_name in ('Support Vector', 'SVR', 'SVM', 'Neural Network', 'Ridge', 'Ridge Regression', 'Linear Regression', 'Logistic Regression', 'KNN'):
                from sklearn.compose import TransformedTargetRegressor
                from sklearn.preprocessing import StandardScaler
                model = TransformedTargetRegressor(regressor=model, transformer=StandardScaler())
                
            model.fit(X, y)"""

content = content.replace(old_ttr_deploy, new_ttr_deploy)

with open(path, "w", encoding="utf-8") as f:
    f.write(content)

print("Applied target scaling and categorical encoding fixes.")
