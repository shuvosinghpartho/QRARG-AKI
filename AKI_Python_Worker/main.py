"""
AKI Python Worker — Flask app with MongoDB job polling
"""
import os
import sys
import json
import time
import threading
import io

import pandas as pd
from flask import Flask, request, jsonify
from pymongo import MongoClient
from bson.objectid import ObjectId
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)

# ─── MongoDB ─────────────────────────────────────────────────────────────────
MONGODB_URI = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/aki_db')
MODEL_DIR = os.getenv('MODEL_DIR', os.path.join(os.path.dirname(__file__), 'models'))
os.makedirs(MODEL_DIR, exist_ok=True)

client = MongoClient(MONGODB_URI)
db = client.get_default_database()
jobs_col = db['jobs']
users_col = db['users']


# ─── Helpers ─────────────────────────────────────────────────────────────────

def update_job(job_id, status, progress=None, result=None, error=None):
    update = {'status': status, 'updated_at': __import__('datetime').datetime.utcnow()}
    if progress is not None:
        update['progress'] = progress
    if result is not None:
        update['result'] = result
    if error is not None:
        update['error'] = error
    jobs_col.update_one({'_id': ObjectId(job_id)}, {'$set': update})


def read_dataset(dataset_path):
    """Read CSV or Excel from path, return pandas DataFrame."""
    if not dataset_path or not os.path.exists(dataset_path):
        raise FileNotFoundError(f"Dataset file not found: {dataset_path}")
    
    ext = os.path.splitext(dataset_path)[1].lower()
    if ext == '.csv':
        df = pd.read_csv(dataset_path)
    elif ext in ['.xlsx', '.xls']:
        df = pd.read_excel(dataset_path)
    else:
        raise ValueError(f"Unsupported file format: {ext}")
    return df


def save_dataset(df, user_id, prefix='modified'):
    """Save DataFrame as CSV and return the file path."""
    save_dir = os.path.join(os.path.dirname(__file__), '..', 'AKI_Backend', 'uploads', str(user_id))
    os.makedirs(save_dir, exist_ok=True)
    path = os.path.join(save_dir, f"{prefix}_{int(time.time())}.csv")
    df.to_csv(path, index=False)
    return os.path.abspath(path)


def get_deployed_model_path(user_id, project_id):
    """Get the deployed model path from MongoDB user's project."""
    user = users_col.find_one({'_id': ObjectId(user_id)})
    if not user:
        return None
    for project in user.get('projects', []):
        if str(project.get('_id')) == str(project_id):
            deployed = project.get('deployed_model', {})
            if deployed:
                return deployed.get('model_path')
    return None


def update_project_modified_path(user_id, project_id, new_path):
    """Update modified_dataset_path in user's project."""
    users_col.update_one(
        {'_id': ObjectId(user_id), 'projects._id': ObjectId(project_id)},
        {'$set': {'projects.$.modified_dataset_path': new_path}}
    )


def update_project_encoding_mappings(user_id, project_id, mappings):
    """Merge encoding mappings into user's project."""
    for key, val in mappings.items():
        users_col.update_one(
            {'_id': ObjectId(user_id), 'projects._id': ObjectId(project_id)},
            {'$set': {f'projects.$.encoding_mappings.{key}': val}}
        )


def save_run_to_project(user_id, project_id, run_name, run_data):
    """Save training run data to user's project."""
    users_col.update_one(
        {'_id': ObjectId(user_id), 'projects._id': ObjectId(project_id)},
        {'$set': {f'projects.$.runs.{run_name}': run_data}}
    )


def update_deployed_model(user_id, project_id, model_info):
    """Update deployed model info in project."""
    users_col.update_one(
        {'_id': ObjectId(user_id), 'projects._id': ObjectId(project_id)},
        {'$set': {'projects.$.deployed_model': model_info}}
    )


# ─── Job Processors ──────────────────────────────────────────────────────────

def process_clean_job(job_id, payload):
    from processors.cleaning import process_clean
    try:
        df = read_dataset(payload['dataset_path'])
        update_job(job_id, 'running', progress=30)

        result = process_clean(payload, df)
        if len(result) == 3:
            df_out, error, extra = result
        else:
            df_out, error = result
            extra = None

        if error:
            update_job(job_id, 'failed', error=error)
            return

        update_job(job_id, 'running', progress=70)

        modified_path = save_dataset(df_out, payload['user_id'], 'cleaned')
        update_project_modified_path(payload['user_id'], payload['project_id'], modified_path)

        rows = df_out.replace({float('nan'): None}).to_dict('records')
        result_data = {
            'modified_path': modified_path,
            'columns': df_out.columns.tolist(),
            'rows': rows,
            'total_rows': len(df_out)
        }
        if extra is not None:
            result_data['extra'] = extra

        update_job(job_id, 'completed', progress=100, result=result_data)
    except Exception as e:
        update_job(job_id, 'failed', error=str(e))


def process_filter_job(job_id, payload):
    from processors.filtering import process_filter, get_column_filter_info
    try:
        df = read_dataset(payload['dataset_path'])
        update_job(job_id, 'running', progress=30)

        # Special action: get filter info only
        if payload.get('action') == 'get_filter_info':
            info = get_column_filter_info(df)
            update_job(job_id, 'completed', progress=100, result={'filter_info': info})
            return

        df_out, error = process_filter(payload, df)
        if error:
            update_job(job_id, 'failed', error=error)
            return

        update_job(job_id, 'running', progress=70)
        modified_path = save_dataset(df_out, payload['user_id'], 'filtered')
        update_project_modified_path(payload['user_id'], payload['project_id'], modified_path)

        rows = df_out.replace({float('nan'): None}).to_dict('records')
        update_job(job_id, 'completed', progress=100, result={
            'modified_path': modified_path,
            'columns': df_out.columns.tolist(),
            'rows': rows,
            'total_rows': len(df_out)
        })
    except Exception as e:
        update_job(job_id, 'failed', error=str(e))


def process_preprocess_job(job_id, payload):
    from processors.preprocessing import process_preprocess
    try:
        df = read_dataset(payload['dataset_path'])
        update_job(job_id, 'running', progress=30)

        result = process_preprocess(payload, df)

        # Visualize action returns (df, err, viz_data)
        if len(result) == 3:
            df_out, error, extra = result
        else:
            df_out, error = result
            extra = None

        if error:
            update_job(job_id, 'failed', error=error)
            return

        update_job(job_id, 'running', progress=70)

        # For visualization: only return chart data, don't save modified
        if payload.get('action') == 'visualize':
            update_job(job_id, 'completed', progress=100, result={'viz_data': extra})
            return

        # If encoding, save mappings
        if payload.get('action') == 'encode' and extra:
            update_project_encoding_mappings(payload['user_id'], payload['project_id'], extra)

        modified_path = save_dataset(df_out, payload['user_id'], 'preprocessed')
        update_project_modified_path(payload['user_id'], payload['project_id'], modified_path)

        rows = df_out.replace({float('nan'): None}).to_dict('records')
        result_data = {
            'modified_path': modified_path,
            'columns': df_out.columns.tolist(),
            'rows': rows,
            'total_rows': len(df_out)
        }
        if extra is not None:
            result_data['extra'] = extra

        update_job(job_id, 'completed', progress=100, result=result_data)
    except Exception as e:
        update_job(job_id, 'failed', error=str(e))


def process_train_job(job_id, payload):
    from processors.training import process_train, save_model_for_deployment
    try:
        df = read_dataset(payload['dataset_path'])
        update_job(job_id, 'running', progress=20)

        # Feature importance action
        if payload.get('action') == 'get_feature_importance':
            _, _, importance = process_train(payload, df)
            update_job(job_id, 'completed', progress=100, result={'feature_importance': importance})
            return

        results, error = process_train(payload, df)
        if error:
            update_job(job_id, 'failed', error=error)
            return

        update_job(job_id, 'running', progress=70)

        # Build run name
        user_id = payload['user_id']
        project_id = payload['project_id']
        user = users_col.find_one({'_id': ObjectId(user_id)})
        run_count = 0
        if user:
            for proj in user.get('projects', []):
                if str(proj.get('_id')) == str(project_id):
                    run_count = len(proj.get('runs', {}))
        run_name = f"Run {run_count + 1}"

        run_data = {
            'problem_type': payload.get('problem_type', 'Classification'),
            'target_column': payload.get('target_column'),
            'selected_features': payload.get('selected_features', []),
            'test_size': payload.get('test_size', 20),
            'cross_val': payload.get('cross_val'),
            'results': results
        }
        save_run_to_project(user_id, project_id, run_name, run_data)

        # If deploy=True, also save model
        deployed_model_info = None
        if payload.get('deploy'):
            model_name = payload.get('deploy_model')
            params = (payload.get('selected_models') or {}).get(model_name, {})
            save_dir = os.path.join(MODEL_DIR, str(user_id), str(project_id))
            model_path, save_err = save_model_for_deployment(
                df, payload.get('target_column'), payload.get('selected_features', []),
                model_name, params, payload.get('problem_type', 'Classification'), save_dir
            )
            if not save_err:
                deployed_model_info = {
                    'model_name': model_name,
                    'model_path': model_path,
                    'target_column': payload.get('target_column'),
                    'selected_features': payload.get('selected_features', []),
                    'selected_parameters': params
                }
                update_deployed_model(user_id, project_id, deployed_model_info)

        update_job(job_id, 'completed', progress=100, result={
            'run_name': run_name,
            'run_data': run_data,
            'deployed_model': deployed_model_info
        })
    except Exception as e:
        update_job(job_id, 'failed', error=str(e))


def process_predict_job(job_id, payload):
    from processors.predict import process_predict
    try:
        update_job(job_id, 'running', progress=30)
        model_path = get_deployed_model_path(payload['user_id'], payload['project_id'])
        result, error = process_predict(payload, model_path)
        if error:
            update_job(job_id, 'failed', error=error)
            return
        update_job(job_id, 'completed', progress=100, result=result)
    except Exception as e:
        update_job(job_id, 'failed', error=str(e))


# ─── Job Dispatcher ──────────────────────────────────────────────────────────

def dispatch_job(job):
    job_id = str(job['_id'])
    job_type = job['type']
    payload = job.get('payload', {})

    processor_map = {
        'clean': process_clean_job,
        'filter': process_filter_job,
        'preprocess': process_preprocess_job,
        'train': process_train_job,
        'predict': process_predict_job
    }

    fn = processor_map.get(job_type)
    if fn:
        fn(job_id, payload)
    else:
        update_job(job_id, 'failed', error=f"Unknown job type: {job_type}")


# ─── Background Polling Thread ────────────────────────────────────────────────

def poll_jobs():
    print("🔄 Job polling started...")
    while True:
        try:
            job = jobs_col.find_one_and_update(
                {'status': 'pending'},
                {'$set': {'status': 'running', 'updated_at': __import__('datetime').datetime.utcnow()}},
                return_document=True
            )
            if job:
                print(f"⚙️  Processing job {job['_id']} (type={job['type']})")
                t = threading.Thread(target=dispatch_job, args=(job,), daemon=True)
                t.start()
            else:
                time.sleep(2)
        except Exception as e:
            print(f"Polling error: {e}")
            time.sleep(5)


# ─── Flask Routes ─────────────────────────────────────────────────────────────

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'worker': 'AKI Python Worker'})


@app.route('/process', methods=['POST'])
def trigger_process():
    """Backend notifies worker of a new job — immediately processes it."""
    data = request.json
    job_id = data.get('job_id')
    if not job_id:
        return jsonify({'message': 'job_id required'}), 400

    job = jobs_col.find_one({'_id': ObjectId(job_id), 'status': 'pending'})
    if not job:
        return jsonify({'message': 'Job not found or not pending'}), 404

    # Process async
    t = threading.Thread(target=dispatch_job, args=(job,), daemon=True)
    t.start()
    return jsonify({'message': f'Processing job {job_id}'}), 200


# ─── Init __init__.py ─────────────────────────────────────────────────────────

if __name__ == '__main__':
    # Start background polling
    poll_thread = threading.Thread(target=poll_jobs, daemon=True)
    poll_thread.start()

    port = int(os.getenv('PORT', 8000))
    print(f"🚀 AKI Python Worker starting on port {port}")
    app.run(host='0.0.0.0', port=port, debug=False, use_reloader=False)
