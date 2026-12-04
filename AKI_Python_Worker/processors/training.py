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
    elif name in ('Support Vector', 'SVC', 'SVM'):
        from sklearn.svm import SVC
        return SVC(C=params.get('C', 1.0), kernel=params.get('kernel', 'rbf'),
                   gamma=params.get('gamma', 'scale'), probability=True)
    elif name in ('Logistic Regression', 'Linear Regression'):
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
    elif name in ('Naive Bayes', 'GaussianNB'):
        from sklearn.naive_bayes import GaussianNB
        return GaussianNB()
    elif name in ('Ridge', 'Ridge Classifier'):
        from sklearn.linear_model import RidgeClassifier
        return RidgeClassifier(alpha=params.get('alpha', 1.0))
    return None


def init_reg_model(name, params):
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler

    if name == 'Random Forest':
        from sklearn.ensemble import RandomForestRegressor
        return RandomForestRegressor(n_estimators=int(params.get('n_estimators', 200)),
                                      max_depth=params.get('max_depth', None) or None,
                                      min_samples_split=int(params.get('min_samples_split', 2)),
                                      min_samples_leaf=int(params.get('min_samples_leaf', 1)),
                                      random_state=42)
    elif name in ('Support Vector', 'SVR', 'SVM'):
        from sklearn.svm import SVR
        c_val = float(params.get('C', 50.0))
        return make_pipeline(StandardScaler(), SVR(C=c_val, kernel=params.get('kernel', 'rbf'), gamma='scale'))
    elif name in ('Linear Regression', 'Logistic Regression'):
        from sklearn.linear_model import LinearRegression
        return make_pipeline(StandardScaler(), LinearRegression())
    elif name == 'Decision Tree':
        from sklearn.tree import DecisionTreeRegressor
        return DecisionTreeRegressor(criterion=params.get('criterion', 'squared_error'),
                                      max_depth=params.get('max_depth', None) or None,
                                      min_samples_split=int(params.get('min_samples_split', 5)),
                                      random_state=42)
    elif name == 'Gradient Boosting':
        from sklearn.ensemble import GradientBoostingRegressor
        return GradientBoostingRegressor(n_estimators=int(params.get('n_estimators', 200)),
                                          learning_rate=float(params.get('learning_rate', 0.05)),
                                          max_depth=int(params.get('max_depth', 5)),
                                          subsample=0.8,
                                          random_state=42)
    elif name == 'KNN':
        from sklearn.neighbors import KNeighborsRegressor
        return make_pipeline(StandardScaler(), KNeighborsRegressor(n_neighbors=int(params.get('n_neighbors', 5)), weights='distance'))
    elif name in ('Ridge', 'Ridge Regression'):
        from sklearn.linear_model import RidgeCV
        return make_pipeline(StandardScaler(), RidgeCV(alphas=[0.1, 1.0, 10.0, 100.0]))
    elif name == 'Neural Network':
        from sklearn.neural_network import MLPRegressor
        layers = params.get('hidden_layer_sizes', '128,128,64')
        if isinstance(layers, str):
            layers = tuple(int(x) for x in layers.split(',') if x.strip())
        return make_pipeline(
            StandardScaler(),
            MLPRegressor(hidden_layer_sizes=layers,
                         activation=params.get('activation', 'relu'),
                         solver=params.get('solver', 'adam'),
                         alpha=float(params.get('alpha', 0.001)),
                         max_iter=int(params.get('max_iter', 1000)),
                         early_stopping=True,
                         random_state=42)
        )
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
        if col in df_model.columns and (df_model[col].dtype == 'object' or not pd.api.types.is_numeric_dtype(df_model[col])):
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

    if y.nunique() < 2:
        return None, f"Target column '{target_column}' must have at least 2 distinct classes. Found: {list(y.unique())}"

    test_size_float = float(test_size) / 100.0
    try:
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=test_size_float, random_state=42, stratify=y)
    except Exception:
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

            # Prevent MongoDB 16MB document limit overflow & browser crash
            # when target column has many distinct classes (e.g. continuous float or > 30 classes)
            if len(all_classes) <= 30:
                cm_data = cm.tolist()
                class_names_data = all_classes
                report_data = report
                cm_note = None
            else:
                cm_data = None
                class_names_data = all_classes[:30]
                report_data = {k: v for k, v in report.items() if k in ('accuracy', 'macro avg', 'weighted avg')}
                for c in all_classes[:20]:
                    if c in report:
                        report_data[c] = report[c]
                cm_note = f"Confusion matrix omitted ({len(all_classes)} classes exceeds 30 limit) to prevent document size overflow and browser freeze."

            res_obj = {
                'accuracy': round(acc * 100, 4),
                'precision': round(report.get('weighted avg', {}).get('precision', 0) * 100, 4),
                'recall': round(report.get('weighted avg', {}).get('recall', 0) * 100, 4),
                'f1': round(report.get('weighted avg', {}).get('f1-score', 0) * 100, 4),
                'report': report_data,
                'confusion_matrix': cm_data,
                'class_names': class_names_data
            }
            if cm_note:
                res_obj['confusion_matrix_note'] = cm_note

            results[model_name] = {
                'parameters': params,
                'results': res_obj
            }
        except Exception as e:
            results[model_name] = {'error': str(e)}

    return results, None


def train_regression(df, target_column, selected_features, test_size, selected_models):
    """Train multiple regression models and return results."""
    results = {}

    import warnings
    warnings.filterwarnings('ignore', category=RuntimeWarning)

    # Only keep selected features + target
    cols_needed = [c for c in selected_features + [target_column] if c in df.columns]
    df_model = df[cols_needed].copy()
    
    # Convert target to numeric and drop any rows where target is invalid / NaN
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
    
    X = X_raw.astype(float)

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
            # Wrap models sensitive to target scale so they can handle arbitrary target ranges flawlessly
            if model_name in ('Support Vector', 'SVR', 'SVM', 'Neural Network', 'Ridge', 'Ridge Regression', 'Linear Regression', 'Logistic Regression', 'KNN'):
                from sklearn.compose import TransformedTargetRegressor
                from sklearn.preprocessing import StandardScaler
                model = TransformedTargetRegressor(regressor=model, transformer=StandardScaler())
                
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

            # Compute exact test set statistics & scatter plot points evaluated during training
            from sklearn.metrics import median_absolute_error, max_error
            y_true_arr = np.asarray(y_test, dtype=float).ravel()
            y_pred_arr = np.asarray(y_pred, dtype=float).ravel()
            valid_mask = np.isfinite(y_true_arr) & np.isfinite(y_pred_arr)
            y_true_eval = y_true_arr[valid_mask]
            y_pred_eval = y_pred_arr[valid_mask]

            mean_actual = float(np.mean(y_true_eval))
            mean_predicted = float(np.mean(y_pred_eval))
            median_ae = float(median_absolute_error(y_true_eval, y_pred_eval))
            max_ae = float(max_error(y_true_eval, y_pred_eval))
            mean_bias = float(mean_predicted - mean_actual)

            n_samples = len(y_true_eval)
            if n_samples > 1000:
                indices = np.linspace(0, n_samples - 1, 1000, dtype=int)
                actual_points = [round(float(y_true_eval[i]), 4) for i in indices]
                pred_points = [round(float(y_pred_eval[i]), 4) for i in indices]
            else:
                actual_points = [round(float(a), 4) for a in y_true_eval]
                pred_points = [round(float(p), 4) for p in y_pred_eval]

            min_val = min(float(np.min(y_true_eval)), float(np.min(y_pred_eval)))
            max_val = max(float(np.max(y_true_eval)), float(np.max(y_pred_eval)))

            results[model_name] = {
                'parameters': params,
                'results': {
                    'mse': round(mse, 6), 'rmse': round(rmse, 6),
                    'mae': round(mae, 6), 'r2': round(r2, 6),
                    'msle': round(msle, 6) if msle is not None else None,
                    'rmsle': round(rmsle, 6) if rmsle is not None else None,
                    'mape': round(mape, 4) if mape is not None else None
                },
                'test_metrics': {
                    'mean_actual': round(mean_actual, 4),
                    'mean_predicted': round(mean_predicted, 4),
                    'mae': round(mae, 4),
                    'median_absolute_error': round(median_ae, 4),
                    'max_error': round(max_ae, 4),
                    'mean_prediction_bias': round(mean_bias, 4),
                    'r2': round(r2, 4),
                    'rmse': round(rmse, 4),
                    'sample_count': int(n_samples)
                },
                'scatter': {
                    'actual': actual_points,
                    'predicted': pred_points,
                    'min_val': round(min_val, 4),
                    'max_val': round(max_val, 4)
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
        if not params or not isinstance(params, dict):
            params = {}

        if not target_column or target_column not in df.columns:
            return None, f"Target column '{target_column}' not found in dataset."

        valid_features = [c for c in (selected_features or []) if c in df.columns and c != target_column]
        if not valid_features:
            valid_features = [c for c in df.columns if c != target_column]

        selected_features = valid_features

        df_model = df[selected_features + [target_column]].dropna(subset=[target_column])
        X = df_model[selected_features].copy()
        y = df_model[target_column]

        from sklearn.preprocessing import LabelEncoder
        label_encoders = {}

        # Encode non-numeric columns for Classification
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
                selected_features = list(X.columns)

        if problem_type == 'Classification':
            y = y.astype(str)
            
            # Fill NaN for features
            for col in selected_features:
                if col in X.columns and X[col].isnull().any():
                    if pd.api.types.is_numeric_dtype(X[col]):
                        median_val = X[col].median()
                        X[col] = X[col].fillna(0 if pd.isna(median_val) else median_val)
                    else:
                        mode_val = X[col].mode()
                        X[col] = X[col].fillna(mode_val[0] if not mode_val.empty else 0)
                        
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
