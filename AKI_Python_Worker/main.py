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
        try:
            df = pd.read_csv(dataset_path)
        except Exception as csv_err:
            print(f"[read_dataset] Warning: Standard CSV parsing failed ({csv_err}). Retrying with on_bad_lines='skip'...")
            try:
                df = pd.read_csv(dataset_path, on_bad_lines='skip', engine='python')
            except Exception:
                try:
                    df = pd.read_csv(dataset_path, on_bad_lines='skip')
                except Exception:
                    raise csv_err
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
    """Get the deployed model path from MongoDB user's project or disk fallback."""
    user = users_col.find_one({'_id': ObjectId(user_id)})
    if user:
        for project in user.get('projects', []):
            if str(project.get('_id')) == str(project_id):
                deployed = project.get('deployed_model', {})
                if deployed and deployed.get('model_path') and os.path.exists(deployed.get('model_path')):
                    return deployed.get('model_path')
    # Fallback: check MODEL_DIR/<user_id>/<project_id>/deployed_model.pkl
    fallback = os.path.join(MODEL_DIR, str(user_id), str(project_id), 'deployed_model.pkl')
    if os.path.exists(fallback):
        return fallback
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
    """Save training run data to user's project with 16MB document size protection."""
    try:
        users_col.update_one(
            {'_id': ObjectId(user_id), 'projects._id': ObjectId(project_id)},
            {'$set': {f'projects.$.runs.{run_name}': run_data}}
        )
    except Exception as e:
        print(f"[save_run_to_project] Primary update failed: {e}. Executing size-reduction fallback...")
        try:
            # Strip large matrices and reports
            if isinstance(run_data, dict) and 'results' in run_data:
                sanitized_results = {}
                for m_name, m_res in run_data['results'].items():
                    if isinstance(m_res, dict) and 'results' in m_res:
                        res_copy = dict(m_res['results'])
                        res_copy['confusion_matrix'] = None
                        if 'report' in res_copy and isinstance(res_copy['report'], dict):
                            res_copy['report'] = {k: v for k, v in res_copy['report'].items() if k in ('accuracy', 'macro avg', 'weighted avg')}
                        sanitized_results[m_name] = {'parameters': m_res.get('parameters', {}), 'results': res_copy}
                    else:
                        sanitized_results[m_name] = m_res
                run_data['results'] = sanitized_results

            # Also prune older runs if project has more than 10 runs
            user = users_col.find_one({'_id': ObjectId(user_id)})
            if user:
                for proj in user.get('projects', []):
                    if str(proj.get('_id')) == str(project_id):
                        existing_runs = proj.get('runs', {})
                        if len(existing_runs) > 10:
                            keys_to_remove = list(existing_runs.keys())[:-10]
                            unset_dict = {f'projects.$.runs.{k}': "" for k in keys_to_remove}
                            users_col.update_one(
                                {'_id': ObjectId(user_id), 'projects._id': ObjectId(project_id)},
                                {'$unset': unset_dict}
                            )

            users_col.update_one(
                {'_id': ObjectId(user_id), 'projects._id': ObjectId(project_id)},
                {'$set': {f'projects.$.runs.{run_name}': run_data}}
            )
            print(f"[save_run_to_project] Fallback update succeeded for {run_name}!")
        except Exception as retry_err:
            print(f"[save_run_to_project] Fallback failed: {retry_err}")
            raise retry_err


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
            if save_err:
                print(f"[process_train] Error saving model for deployment: {save_err}")
                update_job(job_id, 'failed', error=f"Deploy error: {save_err}")
                return

            model_eval = results.get(model_name, {})
            deployed_model_info = {
                'model_name': model_name,
                'model_path': model_path,
                'target_column': payload.get('target_column'),
                'selected_features': payload.get('selected_features', []),
                'selected_parameters': params,
                'run_name': payload.get('from_run') or run_name,
                'test_metrics': model_eval.get('test_metrics'),
                'scatter': model_eval.get('scatter'),
                'results': model_eval.get('results')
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
        if not payload.get('dataset_path') and payload.get('user_id') and payload.get('project_id'):
            user = users_col.find_one({'_id': ObjectId(payload['user_id'])})
            if user:
                for proj in user.get('projects', []):
                    if str(proj.get('_id')) == str(payload['project_id']):
                        payload['dataset_path'] = proj.get('modified_dataset_path') or proj.get('raw_dataset_path')
                        if not payload.get('target_column') and proj.get('deployed_model'):
                            payload['target_column'] = proj.get('deployed_model', {}).get('target_column')
                        if not payload.get('selected_features') and proj.get('deployed_model'):
                            payload['selected_features'] = proj.get('deployed_model', {}).get('selected_features')
        model_path = get_deployed_model_path(payload['user_id'], payload['project_id'])
        result, error = process_predict(payload, model_path)
        if error:
            update_job(job_id, 'failed', error=error)
            return
        update_job(job_id, 'completed', progress=100, result=result)
    except Exception as e:
        update_job(job_id, 'failed', error=str(e))


def process_auto_preprocess_job(job_id, payload):
    from processors.auto_preprocess import process_auto_preprocess
    try:
        df = read_dataset(payload['dataset_path'])
        update_job(job_id, 'running', progress=25)

        df_out, error, summary = process_auto_preprocess(payload, df)
        if error:
            update_job(job_id, 'failed', error=error)
            return

        update_job(job_id, 'running', progress=75)

        if summary and summary.get('encoding_mappings'):
            update_project_encoding_mappings(payload['user_id'], payload['project_id'], summary['encoding_mappings'])

        modified_path = save_dataset(df_out, payload['user_id'], 'auto_preprocessed')
        update_project_modified_path(payload['user_id'], payload['project_id'], modified_path)

        rows = df_out.replace({float('nan'): None}).to_dict('records')
        result_data = {
            'modified_path': modified_path,
            'columns': df_out.columns.tolist(),
            'rows': rows,
            'total_rows': len(df_out),
            'summary': summary
        }
        update_job(job_id, 'completed', progress=100, result=result_data)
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
        'predict': process_predict_job,
        'auto_preprocess': process_auto_preprocess_job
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


@app.route('/predict/test-metrics', methods=['POST'])
def get_prediction_test_metrics():
    """Direct calculation of regression test statistics & actual vs predicted data."""
    try:
        from processors.predict import calculate_test_metrics, load_model
        data = request.json or {}
        user_id = data.get('user_id')
        project_id = data.get('project_id')

        dataset_path = data.get('dataset_path')
        target_column = data.get('target_column')
        selected_features = data.get('selected_features')
        model_name = data.get('model_name')
        test_size = data.get('test_size', 20)

        deployment_data = None
        model_params = None
        expected_metrics = data.get('expected_metrics')
        run_key = data.get('run')

        if user_id and project_id:
            try:
                user = users_col.find_one({'_id': ObjectId(user_id)})
                if user:
                    for proj in user.get('projects', []):
                        if str(proj.get('_id')) == str(project_id):
                            if not dataset_path:
                                dataset_path = proj.get('modified_dataset_path') or proj.get('raw_dataset_path')
                            dep = proj.get('deployed_model', {})
                            if dep:
                                if not target_column:
                                    target_column = dep.get('target_column')
                                if not selected_features:
                                    selected_features = dep.get('selected_features')
                                if not model_name:
                                    model_name = dep.get('model_name')
                                model_params = dep.get('selected_parameters')
                            runs = proj.get('runs', {})
                            if runs:
                                run_data = runs.get(run_key) if run_key and run_key in runs else list(runs.values())[-1]
                                if run_data:
                                    if not target_column:
                                        target_column = run_data.get('target_column')
                                    if not selected_features:
                                        selected_features = run_data.get('selected_features')
                                    if not test_size:
                                        test_size = run_data.get('test_size', 20)
                                    if not model_name and run_data.get('results'):
                                        valid_m = [m for m, mv in run_data['results'].items() if not mv.get('error')]
                                        if valid_m:
                                            model_name = valid_m[0]
                                    if model_name and run_data.get('results', {}).get(model_name):
                                        model_obj = run_data['results'][model_name]
                                        model_params = model_obj.get('parameters')
                                        if not expected_metrics:
                                            expected_metrics = model_obj.get('results')
                                        # If already cached in run_data, return immediately!
                                        if model_obj.get('test_metrics') and model_obj.get('scatter'):
                                            return jsonify({
                                                'success': True,
                                                'result': {
                                                    'metrics': model_obj['test_metrics'],
                                                    'scatter': model_obj['scatter'],
                                                    'sample_count': model_obj['test_metrics'].get('sample_count', len(model_obj['scatter'].get('actual', []))),
                                                    'target_column': target_column or run_data.get('target_column'),
                                                    'model_name': model_name
                                                }
                                            }), 200
            except Exception as db_err:
                print(f"[get_prediction_test_metrics] DB lookup warning: {db_err}")

        model_path = None
        if user_id and project_id:
            model_path = get_deployed_model_path(user_id, project_id)
        if model_path and os.path.exists(model_path):
            try:
                deployment_data = load_model(model_path)
            except Exception as m_err:
                print(f"[get_prediction_test_metrics] Model load warning: {m_err}")

        if not dataset_path or not os.path.exists(dataset_path):
            root_test = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'test_dataset.csv'))
            if os.path.exists(root_test):
                dataset_path = root_test
            else:
                return jsonify({'success': False, 'message': 'Dataset file not found.'}), 404

        df = read_dataset(dataset_path)

        result, err = calculate_test_metrics(
            deployment_data=deployment_data,
            df=df,
            target_column=target_column,
            selected_features=selected_features,
            test_size=test_size,
            model_name=model_name,
            model_params=model_params,
            expected_metrics=expected_metrics
        )

        if err:
            return jsonify({'success': False, 'message': err}), 400

        # Cache metrics back into MongoDB run for instant future reads
        if user_id and project_id and run_key and model_name and result:
            try:
                update_key_metrics = f"projects.$[p].runs.{run_key}.results.{model_name}.test_metrics"
                update_key_scatter = f"projects.$[p].runs.{run_key}.results.{model_name}.scatter"
                users_col.update_one(
                    {'_id': ObjectId(user_id)},
                    {'$set': {
                        update_key_metrics: result['metrics'],
                        update_key_scatter: result['scatter']
                    }},
                    array_filters=[{'p._id': ObjectId(project_id)}]
                )
            except Exception as cache_err:
                print(f"[get_prediction_test_metrics] Cache update warning: {cache_err}")

        return jsonify({'success': True, 'result': result}), 200

    except Exception as e:
        print(f"[get_prediction_test_metrics] Error: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500


# ─── Init __init__.py ─────────────────────────────────────────────────────────

if __name__ == '__main__':
    # Start background polling
    poll_thread = threading.Thread(target=poll_jobs, daemon=True)
    poll_thread.start()

    port = int(os.getenv('PORT', 8000))
    print(f"🚀 AKI Python Worker starting on port {port}")
    app.run(host='0.0.0.0', port=port, debug=False, use_reloader=False)
