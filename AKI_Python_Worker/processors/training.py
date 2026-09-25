import pandas as pd
import numpy as np
import pickle
import os
from sklearn.model_selection import train_test_split
from sklearn.metrics import (accuracy_score, confusion_matrix, classification_report,
                              mean_squared_error, mean_absolute_error, r2_score)


# ─── Model Initializers ────────────────────────────────────────────────────────

def init_cls_model(name, params):
    if name == 'Random Forest':
        from sklearn.ensemble import RandomForestClassifier
        return RandomForestClassifier(n_estimators=params.get('n_estimators', 100),
                                       max_depth=params.get('max_depth', None) or None,
                                       min_samples_split=params.get('min_samples_split', 2),
                                       min_samples_leaf=params.get('min_samples_leaf', 1))
    elif name == 'Support Vector':
        from sklearn.svm import SVC
        return SVC(C=params.get('C', 1.0), kernel=params.get('kernel', 'rbf'),
                   gamma=params.get('gamma', 'scale'))
    elif name == 'Logistic Regression':
        from sklearn.linear_model import LogisticRegression
        return LogisticRegression(C=params.get('C', 1.0), max_iter=params.get('max_iter', 200))
    elif name == 'Decision Tree':
        from sklearn.tree import DecisionTreeClassifier
        return DecisionTreeClassifier(criterion=params.get('criterion', 'gini'),
                                       max_depth=params.get('max_depth', None) or None)
    elif name == 'Gradient Boosting':
        from sklearn.ensemble import GradientBoostingClassifier
        return GradientBoostingClassifier(n_estimators=params.get('n_estimators', 100),
                                           learning_rate=params.get('learning_rate', 0.1),
                                           max_depth=params.get('max_depth', 3))
    elif name == 'KNN':
        from sklearn.neighbors import KNeighborsClassifier
        return KNeighborsClassifier(n_neighbors=params.get('n_neighbors', 5))
    elif name == 'Neural Network':
        from sklearn.neural_network import MLPClassifier
        layers = params.get('hidden_layer_sizes', '100,100')
        if isinstance(layers, str):
            layers = tuple(int(x) for x in layers.split(',') if x.strip())
        return MLPClassifier(hidden_layer_sizes=layers,
                             activation=params.get('activation', 'relu'),
                             solver=params.get('solver', 'adam'),
                             alpha=params.get('alpha', 0.0001),
                             max_iter=params.get('max_iter', 300))
    elif name == 'Naive Bayes':
        from sklearn.naive_bayes import GaussianNB
        return GaussianNB()
    return None


def init_reg_model(name, params):
    if name == 'Random Forest':
        from sklearn.ensemble import RandomForestRegressor
        return RandomForestRegressor(n_estimators=params.get('n_estimators', 100),
                                      max_depth=params.get('max_depth', None) or None,
                                      min_samples_split=params.get('min_samples_split', 2),
                                      min_samples_leaf=params.get('min_samples_leaf', 1))
    elif name == 'Support Vector':
        from sklearn.svm import SVR
        return SVR(C=params.get('C', 1.0), kernel=params.get('kernel', 'rbf'))
    elif name == 'Linear Regression':
        from sklearn.linear_model import LinearRegression
        return LinearRegression()
    elif name == 'Decision Tree':
        from sklearn.tree import DecisionTreeRegressor
        return DecisionTreeRegressor(criterion=params.get('criterion', 'squared_error'),
                                      max_depth=params.get('max_depth', None) or None)
    elif name == 'Gradient Boosting':
        from sklearn.ensemble import GradientBoostingRegressor
        return GradientBoostingRegressor(n_estimators=params.get('n_estimators', 100),
                                          learning_rate=params.get('learning_rate', 0.1),
                                          max_depth=params.get('max_depth', 3))
    elif name == 'KNN':
        from sklearn.neighbors import KNeighborsRegressor
        return KNeighborsRegressor(n_neighbors=params.get('n_neighbors', 5))
    elif name == 'Ridge':
        from sklearn.linear_model import Ridge
        return Ridge(alpha=params.get('alpha', 1.0))
    elif name == 'Neural Network':
        from sklearn.neural_network import MLPRegressor
        layers = params.get('hidden_layer_sizes', '100,100')
        if isinstance(layers, str):
            layers = tuple(int(x) for x in layers.split(',') if x.strip())
        return MLPRegressor(hidden_layer_sizes=layers,
                            activation=params.get('activation', 'relu'),
                            solver=params.get('solver', 'adam'),
                            alpha=params.get('alpha', 0.0001),
                            max_iter=params.get('max_iter', 300))
    return None


# ─── Training ──────────────────────────────────────────────────────────────────

def train_classification(df, target_column, selected_features, test_size, selected_models):
    """Train multiple classification models and return results."""
    results = {}

    # Only keep selected features + target, drop rows with NaN in target
    cols_needed = [c for c in selected_features + [target_column] if c in df.columns]
    df_model = df[cols_needed].copy()
    df_model = df_model.dropna(subset=[target_column])
    
    # Auto-encode non-numeric feature columns using LabelEncoder
    from sklearn.preprocessing import LabelEncoder
    label_encoders = {}
    for col in selected_features:
        if col in df_model.columns and df_model[col].dtype == 'object':
            le = LabelEncoder()
            df_model[col] = le.fit_transform(df_model[col].fillna('__missing__').astype(str))
            label_encoders[col] = le
    
    # Fill remaining NaN in features with median/mode
    for col in selected_features:
        if col in df_model.columns and df_model[col].isnull().any():
            if pd.api.types.is_numeric_dtype(df_model[col]):
                median_val = df_model[col].median()
                if pd.isna(median_val):
                    median_val = 0
                df_model[col] = df_model[col].fillna(median_val)
            else:
                mode_val = df_model[col].mode()
                df_model[col] = df_model[col].fillna(mode_val[0] if not mode_val.empty else 0)
    
    X = df_model[selected_features]
    y = df_model[target_column].astype(str)

    print(f"[train_classification] X shape: {X.shape}, y shape: {y.shape}")
    if len(X) == 0:
        return None, f"Dataset is empty after preprocessing. Check your features and target column."

    test_size_float = float(test_size) / 100.0
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=test_size_float, random_state=42)

    all_classes = sorted(y.unique())

    for model_name, params in selected_models.items():
        model = init_cls_model(model_name, params)
        if model is None:
            results[model_name] = {'error': f"Unknown model: {model_name}"}
            continue
        try:
            model.fit(X_train, y_train)
            y_pred = model.predict(X_test)

            acc = accuracy_score(y_test, y_pred)
            report = classification_report(y_test, y_pred, target_names=all_classes,
                                           labels=all_classes, output_dict=True, zero_division=0)
            cm = confusion_matrix(y_test, y_pred, labels=all_classes)

            results[model_name] = {
                'parameters': params,
                'results': {
                    'accuracy': round(acc * 100, 4),
                    'precision': round(report.get('weighted avg', {}).get('precision', 0) * 100, 4),
                    'recall': round(report.get('weighted avg', {}).get('recall', 0) * 100, 4),
                    'f1': round(report.get('weighted avg', {}).get('f1-score', 0) * 100, 4),
                    'report': report,
                    'confusion_matrix': cm.tolist(),
                    'class_names': all_classes
                }
            }
        except Exception as e:
            results[model_name] = {'error': str(e)}

    return results, None


def train_regression(df, target_column, selected_features, test_size, selected_models):
    """Train multiple regression models and return results."""
    results = {}

    # Only keep selected features + target
    cols_needed = [c for c in selected_features + [target_column] if c in df.columns]
    df_model = df[cols_needed].copy()
    df_model = df_model.dropna(subset=[target_column])
    
    # Auto-encode non-numeric feature columns
    from sklearn.preprocessing import LabelEncoder
    for col in selected_features:
        if col in df_model.columns and df_model[col].dtype == 'object':
            le = LabelEncoder()
            df_model[col] = le.fit_transform(df_model[col].fillna('__missing__').astype(str))
    
    try:
        for col in selected_features:
            if col in df_model.columns:
                df_model[col] = pd.to_numeric(df_model[col], errors='coerce')
        df_model[target_column] = pd.to_numeric(df_model[target_column], errors='coerce')
        # Fill NaN with median instead of dropping
        for col in selected_features + [target_column]:
            if col in df_model.columns and df_model[col].isnull().any():
                median_val = df_model[col].median()
                if pd.isna(median_val):
                    median_val = 0
                df_model[col] = df_model[col].fillna(median_val)
    except:
        pass

    X = df_model[selected_features]
    y = df_model[target_column]

    print(f"[train_regression] X shape: {X.shape}, y shape: {y.shape}")
    if len(X) == 0:
        return None, f"Dataset is empty after preprocessing. Check your features and target column."

    non_numeric = X.select_dtypes(include=['object']).columns.tolist()
    if non_numeric:
        return None, f"Features contain non-numeric columns: {non_numeric}. Please encode them first."

    test_size_float = float(test_size) / 100.0
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=test_size_float, random_state=42)

    for model_name, params in selected_models.items():
        model = init_reg_model(model_name, params)
        if model is None:
            results[model_name] = {'error': f"Unknown model: {model_name}"}
            continue
        try:
            model.fit(X_train, y_train)
            y_pred = model.predict(X_test)

            mse = float(mean_squared_error(y_test, y_pred))
            mae = float(mean_absolute_error(y_test, y_pred))
            r2 = float(r2_score(y_test, y_pred))
            rmse = float(np.sqrt(mse))

            # MSLE / RMSLE (only when no negatives)
            try:
                from sklearn.metrics import mean_squared_log_error
                if (y_test > 0).all() and (y_pred > 0).all():
                    msle = float(mean_squared_log_error(y_test, y_pred))
                    rmsle = float(np.sqrt(msle))
                else:
                    msle, rmsle = None, None
            except:
                msle, rmsle = None, None

            # MAPE
            try:
                mape = float(np.mean(np.abs((y_test - y_pred) / y_test)) * 100) if (y_test != 0).all() else None
            except:
                mape = None

            results[model_name] = {
                'parameters': params,
                'results': {
                    'mse': round(mse, 6), 'rmse': round(rmse, 6),
                    'mae': round(mae, 6), 'r2': round(r2, 6),
                    'msle': round(msle, 6) if msle is not None else None,
                    'rmsle': round(rmsle, 6) if rmsle is not None else None,
                    'mape': round(mape, 4) if mape is not None else None
                }
            }
        except Exception as e:
            print(f"[train_regression] Error training {model_name}: {str(e)}")
            results[model_name] = {'error': str(e)}

    return results, None


def save_model_for_deployment(df, target_column, selected_features, model_name, params, problem_type, save_dir):
    """Train on full data and save model pickle for deployment."""
    os.makedirs(save_dir, exist_ok=True)

    try:
        df_model = df[selected_features + [target_column]].dropna(subset=[target_column])
        X = df_model[selected_features].copy()
        y = df_model[target_column]

        from sklearn.preprocessing import LabelEncoder
        label_encoders = {}

        # Encode object columns for both Classification and Regression
        for col in selected_features:
            if col in X.columns and X[col].dtype == 'object':
                le = LabelEncoder()
                X[col] = le.fit_transform(X[col].fillna('__missing__').astype(str))
                label_encoders[col] = le

        if problem_type == 'Classification':
            y = y.astype(str)
            
            # Fill NaN for features
            for col in selected_features:
                if col in X.columns and X[col].isnull().any():
                    if pd.api.types.is_numeric_dtype(X[col]):
                        X[col] = X[col].fillna(X[col].median())
                    else:
                        X[col] = X[col].fillna(X[col].mode()[0] if not X[col].mode().empty else 0)
                        
            model = init_cls_model(model_name, params)
        else:
            y = pd.to_numeric(y, errors='coerce')
            for col in selected_features:
                X[col] = pd.to_numeric(X[col], errors='coerce')
            
            # Fill NaN for features — use 0 if median itself is NaN (e.g. all-NaN datetime column)
            for col in selected_features:
                if col in X.columns and X[col].isnull().any():
                    median_val = X[col].median()
                    X[col] = X[col].fillna(0 if pd.isna(median_val) else median_val)
                    
            # Only drop rows where the TARGET is NaN (not features, which are already filled)
            valid_mask = y.notna()
            X = X[valid_mask]
            y = y[valid_mask]
            
            if len(X) == 0:
                return None, "Dataset became empty after preprocessing for deployment."
            
            model = init_reg_model(model_name, params)

        if model is None:
            return None, f"Unknown model: {model_name}"

        model.fit(X, y)

        deployment_data = {
            'model': model,
            'encoders': label_encoders,
            'problem_type': problem_type,
            'selected_features': selected_features,
            'target_column': target_column
        }

        model_path = os.path.join(save_dir, f"deployed_model.pkl")
        with open(model_path, 'wb') as f:
            pickle.dump(deployment_data, f)

        return model_path, None
    except Exception as e:
        return None, str(e)


def get_feature_importance(df, target_column):
    """Get feature importance from a quick Decision Tree."""
    try:
        df_num = df.select_dtypes(include=[np.number])
        if target_column in df_num.columns:
            X = df_num.drop(columns=[target_column])
            y = df_num[target_column]
        else:
            X = df_num
            y = df[target_column]

        if X.empty or len(X.columns) == 0:
            return []

        from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor
        if pd.api.types.is_numeric_dtype(y):
            model = DecisionTreeRegressor(random_state=42)
        else:
            y = y.astype(str)
            model = DecisionTreeClassifier(random_state=42)

        model.fit(X, y)
        importance = pd.DataFrame({'feature': X.columns, 'importance': model.feature_importances_})
        importance = importance.sort_values('importance', ascending=False)
        return importance.to_dict('records')
    except Exception as e:
        print(f"Feature importance error: {e}")
        return []


def process_train(payload, df):
    """Main training dispatcher."""
    action = payload.get('action', 'train')
    target_column = payload.get('target_column')
    selected_features = payload.get('selected_features', [])
    test_size = payload.get('test_size', 20)
    selected_models = payload.get('selected_models', {})
    problem_type = payload.get('problem_type', '')

    if action == 'get_feature_importance':
        importance = get_feature_importance(df, target_column)
        return None, None, importance

    if not target_column or not selected_features:
        return None, "target_column and selected_features are required"

    # Auto-detect problem type if not provided
    if not problem_type:
        if target_column in df.columns:
            unique_vals = df[target_column].dropna().nunique()
            if unique_vals <= 15 or not pd.api.types.is_numeric_dtype(df[target_column]):
                problem_type = 'Classification'
            else:
                problem_type = 'Regression'
        else:
            problem_type = 'Classification'

    print(f"[process_train] problem_type={problem_type}, target={target_column}, features={selected_features}, test_size={test_size}")
    print(f"[process_train] selected_models={list(selected_models.keys())}")
    print(f"[process_train] df shape: {df.shape}")

    if problem_type == 'Classification':
        results, err = train_classification(df, target_column, selected_features, test_size, selected_models)
    else:
        results, err = train_regression(df, target_column, selected_features, test_size, selected_models)

    return results, err
