import pandas as pd
import numpy as np
import pickle
import io


def load_model(model_path):
    """Load a saved model from pickle file."""
    with open(model_path, 'rb') as f:
        data = pickle.load(f)
        # Handle backwards compatibility if it's just a model
        if not isinstance(data, dict) or 'model' not in data:
            return {'model': data, 'encoders': {}, 'selected_features': []}
        return data


def prepare_features(df, selected_features, encoders, problem_type):
    """Prepare features for prediction using saved encoders."""
    X = df[selected_features].copy()
    
    # Apply encoders
    for col in selected_features:
        if col in encoders:
            le = encoders[col]
            # Handle unseen categories by filling with __missing__ and safely transforming
            val_strs = X[col].fillna('__missing__').astype(str)
            # Find unknown classes and map them to a known one (or the first class)
            known_classes = set(le.classes_)
            val_strs = val_strs.apply(lambda x: x if x in known_classes else le.classes_[0])
            X[col] = le.transform(val_strs)
            
    if problem_type != 'Classification':
        for col in selected_features:
            X[col] = pd.to_numeric(X[col], errors='coerce')
            
    # Fill remaining NaNs
    for col in selected_features:
        if X[col].isnull().any():
            if pd.api.types.is_numeric_dtype(X[col]):
                X[col] = X[col].fillna(0) # Simple fallback
            else:
                X[col] = X[col].fillna(X[col].mode()[0] if not X[col].mode().empty else 0)
                
    return X


def predict_single(deployment_data, feature_values, payload_features):
    """
    Predict a single row.
    feature_values: dict {feature_name: value}
    """
    try:
        model = deployment_data['model']
        encoders = deployment_data.get('encoders', {})
        problem_type = deployment_data.get('problem_type', 'Classification')
        
        # Use saved features if available, otherwise fallback to payload
        selected_features = deployment_data.get('selected_features') or payload_features

        row = {}
        for feat in selected_features:
            row[feat] = feature_values.get(feat, None)

        df = pd.DataFrame([row], columns=selected_features)
        X = prepare_features(df, selected_features, encoders, problem_type)
        prediction = model.predict(X)

        # For probability-based prediction
        proba = None
        if hasattr(model, 'predict_proba'):
            try:
                proba_values = model.predict_proba(X)
                classes = model.classes_.tolist() if hasattr(model, 'classes_') else []
                proba = dict(zip([str(c) for c in classes], proba_values[0].round(4).tolist()))
            except:
                pass

        return {
            'prediction': str(prediction[0]),
            'raw_value': float(prediction[0]) if isinstance(prediction[0], (int, float, np.number)) else str(prediction[0]),
            'probabilities': proba
        }, None

    except Exception as e:
        return None, str(e)


def predict_batch(deployment_data, csv_content, payload_features):
    """
    Predict a batch from CSV content string.
    """
    try:
        model = deployment_data['model']
        encoders = deployment_data.get('encoders', {})
        problem_type = deployment_data.get('problem_type', 'Classification')
        selected_features = deployment_data.get('selected_features') or payload_features

        df = pd.read_csv(io.StringIO(csv_content))

        # Check all features are present
        missing = [f for f in selected_features if f not in df.columns]
        if missing:
            return None, f"Missing columns: {missing}"

        X = prepare_features(df, selected_features, encoders, problem_type)
        predictions = model.predict(X)
        df['Prediction'] = predictions

        result_csv = df.to_csv(index=False)
        return result_csv, None

    except Exception as e:
        return None, str(e)


def process_predict(payload, model_path):
    """Main predict dispatcher."""
    if not model_path:
        return None, "No deployed model found. Please deploy a model first."

    try:
        deployment_data = load_model(model_path)
    except Exception as e:
        return None, f"Failed to load model: {e}"

    # Features might be provided in payload, but saved features are preferred
    payload_features = payload.get('selected_features', [])

    action = payload.get('action', 'single')

    if action == 'single':
        result, err = predict_single(deployment_data, payload.get('feature_values', {}), payload_features)
        return result, err
    elif action == 'batch':
        result, err = predict_batch(deployment_data, payload.get('csv_content', ''), payload_features)
        return result, err
    else:
        return None, f"Unknown predict action: {action}"
