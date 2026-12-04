import os
import sys
import unittest
import pandas as pd
import numpy as np
import pickle
import shutil
import time
from unittest.mock import MagicMock, patch, call
from bson.objectid import ObjectId

# Add the current directory to python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Ensure we mock MongoClient before importing main to prevent actual connection warnings or errors
import main
from main import app, read_dataset, save_dataset, update_job, get_deployed_model_path, \
    update_project_modified_path, update_project_encoding_mappings, save_run_to_project, \
    update_deployed_model, dispatch_job, poll_jobs

from processors.cleaning import process_clean
from processors.filtering import process_filter, get_column_filter_info
from processors.preprocessing import process_preprocess
from processors.training import process_train, save_model_for_deployment
from processors.predict import process_predict

class TestPythonWorkerExhaustive(unittest.TestCase):
    @classmethod
    def tearDownClass(cls):
        # Safely close pymongo client to avoid ResourceWarning
        if hasattr(main, 'client'):
            main.client.close()

    def setUp(self):
        # Create a rich dummy dataset
        self.df = pd.DataFrame({
            'id': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
            'name': ['Alice', 'Bob', 'Charlie', 'David', 'Eva', 'Frank', 'Grace', 'Helen', 'Ian', 'Jack'],
            'age': [25.0, 30.0, 35.0, 40.0, np.nan, 28.0, np.nan, 32.0, 45.0, 50.0],
            'salary': [50000.0, 60000.0, 70000.0, 80000.0, 90000.0, 55000.0, 65000.0, 75000.0, 85000.0, 95000.0],
            'city': ['NY', 'LA', 'Chicago', 'Houston', 'Miami', 'NY', 'LA', 'Chicago', 'Houston', 'Miami'],
            'date': ['2023-01-01', '2023-02-01', '2023-03-01', '2023-04-01', '2023-05-01', '2023-06-01', '2023-07-01', '2023-08-01', '2023-09-01', '2023-10-01'],
            'joined': ['yes', 'no', 'yes', 'no', 'yes', 'yes', 'no', 'yes', 'no', 'yes']
        })
        self.temp_dir = os.path.join(os.path.dirname(__file__), 'temp_test')
        os.makedirs(self.temp_dir, exist_ok=True)
        self.app_client = app.test_client()

    def tearDown(self):
        if os.path.exists(self.temp_dir):
            shutil.rmtree(self.temp_dir)

    # ──────────────────────────────────────────────────────────────────────────
    # 1. DATASET READING / WRITING TESTS (main.py helpers)
    # ──────────────────────────────────────────────────────────────────────────

    def test_read_dataset_csv(self):
        csv_path = os.path.join(self.temp_dir, "test.csv")
        self.df.to_csv(csv_path, index=False)
        loaded = read_dataset(csv_path)
        self.assertEqual(len(loaded), len(self.df))
        self.assertEqual(list(loaded.columns), list(self.df.columns))

    def test_read_dataset_excel(self):
        excel_path = os.path.join(self.temp_dir, "test.xlsx")
        self.df.to_excel(excel_path, index=False)
        loaded = read_dataset(excel_path)
        self.assertEqual(len(loaded), len(self.df))
        self.assertEqual(list(loaded.columns), list(self.df.columns))

    def test_read_dataset_errors(self):
        # File not found
        with self.assertRaises(FileNotFoundError):
            read_dataset(os.path.join(self.temp_dir, "does_not_exist.csv"))
        
        # Unsupported format
        txt_path = os.path.join(self.temp_dir, "test.txt")
        with open(txt_path, "w") as f:
            f.write("some data")
        with self.assertRaises(ValueError):
            read_dataset(txt_path)

    def test_save_dataset(self):
        user_id = "6521a00f89d3a123456789ab"
        saved_path = save_dataset(self.df, user_id, 'test_prefix')
        self.assertTrue(os.path.exists(saved_path))
        self.assertIn("test_prefix", saved_path)
        self.assertIn(user_id, saved_path)
        loaded = pd.read_csv(saved_path)
        self.assertEqual(len(loaded), len(self.df))

    # ──────────────────────────────────────────────────────────────────────────
    # 2. DATABASE HELPER TESTS (mocked MongoDB)
    # ──────────────────────────────────────────────────────────────────────────

    @patch('main.jobs_col')
    def test_db_update_job(self, mock_jobs_col):
        job_id = "6521a00f89d3a123456789ab"
        update_job(job_id, 'completed', progress=100, result={'ok': True})
        mock_jobs_col.update_one.assert_called_once()
        call_args = mock_jobs_col.update_one.call_args[0]
        self.assertEqual(call_args[0], {'_id': ObjectId(job_id)})
        self.assertEqual(call_args[1]['$set']['status'], 'completed')
        self.assertEqual(call_args[1]['$set']['progress'], 100)
        self.assertEqual(call_args[1]['$set']['result'], {'ok': True})

    @patch('main.users_col')
    @patch('os.path.exists')
    def test_db_get_deployed_model_path(self, mock_exists, mock_users_col):
        user_id = "6521a00f89d3a123456789ab"
        project_id = "507f1f77bcf86cd799439011"
        mock_exists.return_value = False
        
        # Scenario A: User not found
        mock_users_col.find_one.return_value = None
        self.assertIsNone(get_deployed_model_path(user_id, project_id))
        
        # Scenario B: Project not found
        mock_users_col.find_one.return_value = {'_id': ObjectId(user_id), 'projects': []}
        self.assertIsNone(get_deployed_model_path(user_id, project_id))

        # Scenario C: Project exists but no deployed model
        mock_users_col.find_one.return_value = {
            '_id': ObjectId(user_id),
            'projects': [{'_id': ObjectId(project_id), 'deployed_model': {}}]
        }
        self.assertIsNone(get_deployed_model_path(user_id, project_id))

        # Scenario D: Project exists and has deployed model
        mock_exists.return_value = True
        mock_users_col.find_one.return_value = {
            '_id': ObjectId(user_id),
            'projects': [{'_id': ObjectId(project_id), 'deployed_model': {'model_path': '/path/to/model.pkl'}}]
        }
        self.assertEqual(get_deployed_model_path(user_id, project_id), '/path/to/model.pkl')

    @patch('main.users_col')
    def test_db_project_updates(self, mock_users_col):
        user_id = "6521a00f89d3a123456789ab"
        project_id = "507f1f77bcf86cd799439011"
        
        # test update_project_modified_path
        update_project_modified_path(user_id, project_id, "/new/dataset/path.csv")
        mock_users_col.update_one.assert_called_with(
            {'_id': ObjectId(user_id), 'projects._id': ObjectId(project_id)},
            {'$set': {'projects.$.modified_dataset_path': '/new/dataset/path.csv'}}
        )

        # test update_project_encoding_mappings
        mock_users_col.reset_mock()
        update_project_encoding_mappings(user_id, project_id, {'onehot_col': {'type': 'onehot'}})
        mock_users_col.update_one.assert_called_once_with(
            {'_id': ObjectId(user_id), 'projects._id': ObjectId(project_id)},
            {'$set': {'projects.$.encoding_mappings.onehot_col': {'type': 'onehot'}}}
        )

        # test save_run_to_project
        mock_users_col.reset_mock()
        run_data = {'accuracy': 95.0}
        save_run_to_project(user_id, project_id, "Run 1", run_data)
        mock_users_col.update_one.assert_called_once_with(
            {'_id': ObjectId(user_id), 'projects._id': ObjectId(project_id)},
            {'$set': {'projects.$.runs.Run 1': run_data}}
        )

        # test update_deployed_model
        mock_users_col.reset_mock()
        model_info = {'name': 'Decision Tree'}
        update_deployed_model(user_id, project_id, model_info)
        mock_users_col.update_one.assert_called_once_with(
            {'_id': ObjectId(user_id), 'projects._id': ObjectId(project_id)},
            {'$set': {'projects.$.deployed_model': model_info}}
        )

    # ──────────────────────────────────────────────────────────────────────────
    # 3. JOB DISPATCH WRAPPER TESTS
    # ──────────────────────────────────────────────────────────────────────────

    @patch('main.update_job')
    @patch('main.save_dataset')
    @patch('main.update_project_modified_path')
    @patch('main.read_dataset')
    def test_job_dispatchers_clean_and_filter(self, mock_read, mock_update_path, mock_save, mock_update_job):
        job_id = "6521a00f89d3a123456789ab"
        mock_read.return_value = self.df.copy()
        mock_save.return_value = "/mocked/modified_dataset.csv"
        
        # A. Clean Job Dispatch
        payload_clean = {
            'user_id': '6521a00f89d3a123456789ab',
            'project_id': '507f1f77bcf86cd799439011',
            'dataset_path': '/mocked/input.csv',
            'action': 'drop_columns',
            'columns': ['city']
        }
        dispatch_job({'_id': ObjectId(job_id), 'type': 'clean', 'payload': payload_clean})
        mock_update_job.assert_has_calls([
            call(job_id, 'running', progress=30),
            call(job_id, 'running', progress=70),
            call(job_id, 'completed', progress=100, result=unittest.mock.ANY)
        ])

        # B. Filter Job Info Dispatch
        mock_update_job.reset_mock()
        payload_filter_info = {
            'dataset_path': '/mocked/input.csv',
            'action': 'get_filter_info'
        }
        dispatch_job({'_id': ObjectId(job_id), 'type': 'filter', 'payload': payload_filter_info})
        mock_update_job.assert_has_calls([
            call(job_id, 'running', progress=30),
            call(job_id, 'completed', progress=100, result=unittest.mock.ANY)
        ])
        # verify completed result contains filter_info
        completed_result = mock_update_job.call_args[1]['result']
        self.assertIn('filter_info', completed_result)

    @patch('main.update_job')
    @patch('main.save_dataset')
    @patch('main.update_project_encoding_mappings')
    @patch('main.read_dataset')
    def test_job_dispatchers_preprocess(self, mock_read, mock_update_mappings, mock_save, mock_update_job):
        job_id = "6521a00f89d3a123456789ab"
        mock_read.return_value = self.df.copy()
        mock_save.return_value = "/mocked/preprocessed.csv"

        # Preprocess Encode
        payload_encode = {
            'user_id': '6521a00f89d3a123456789ab',
            'project_id': '507f1f77bcf86cd799439011',
            'dataset_path': '/mocked/input.csv',
            'action': 'encode',
            'method': 'One-hot Encoding',
            'columns': ['joined']
        }
        dispatch_job({'_id': ObjectId(job_id), 'type': 'preprocess', 'payload': payload_encode})
        mock_update_mappings.assert_called_once()
        mock_update_job.assert_has_calls([
            call(job_id, 'running', progress=30),
            call(job_id, 'running', progress=70),
            call(job_id, 'completed', progress=100, result=unittest.mock.ANY)
        ])

    @patch('main.update_job')
    @patch('main.users_col')
    @patch('main.read_dataset')
    def test_job_dispatcher_train(self, mock_read, mock_users_col, mock_update_job):
        job_id = "6521a00f89d3a123456789ab"
        mock_read.return_value = pd.DataFrame({
            'feat1': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
            'feat2': [10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
            'target': ['A', 'A', 'B', 'B', 'A', 'A', 'B', 'B', 'A', 'B']
        })
        mock_users_col.find_one.return_value = {'projects': [{'_id': ObjectId('507f1f77bcf86cd799439011'), 'runs': {}}]}

        # Train with deploy option
        payload_train = {
            'user_id': '6521a00f89d3a123456789ab',
            'project_id': '507f1f77bcf86cd799439011',
            'dataset_path': '/mocked/input.csv',
            'target_column': 'target',
            'selected_features': ['feat1', 'feat2'],
            'test_size': 20,
            'problem_type': 'Classification',
            'selected_models': {'Decision Tree': {}},
            'deploy': True,
            'deploy_model': 'Decision Tree'
        }
        dispatch_job({'_id': ObjectId(job_id), 'type': 'train', 'payload': payload_train})
        mock_update_job.assert_has_calls([
            call(job_id, 'running', progress=20),
            call(job_id, 'running', progress=70),
            call(job_id, 'completed', progress=100, result=unittest.mock.ANY)
        ])

    # ──────────────────────────────────────────────────────────────────────────
    # 4. PROCESSOR LOGIC TESTS (exhaustive covers)
    # ──────────────────────────────────────────────────────────────────────────

    def test_clean_chars_all_and_class_specific(self):
        # Test cleaning on all rows
        df_dirty = self.df.copy()
        df_dirty['city'] = ['N-Y', 'L-A', 'Ch-icago', 'Houst-on', 'Miam-i', 'N-Y', 'L-A', 'Ch-icago', 'Houst-on', 'Miam-i']
        df_out, err = process_clean({'action': 'clean_chars', 'column': 'city', 'chars_to_remove': ['-']}, df_dirty)
        self.assertIsNone(err)
        self.assertEqual(df_out.loc[0, 'city'], 'NY')

        # Test cleaning for a specific class
        df_dirty2 = self.df.copy()
        df_dirty2['city'] = ['N-Y', 'L-A', 'Ch-icago', 'Houst-on', 'Miam-i', 'N-Y', 'L-A', 'Ch-icago', 'Houst-on', 'Miam-i']
        df_out2, err2 = process_clean({'action': 'clean_chars', 'column': 'city', 'chars_to_remove': ['-'], 'target_class': 'N-Y'}, df_dirty2)
        self.assertIsNone(err2)
        self.assertEqual(df_out2.loc[0, 'city'], 'NY') # Changed
        self.assertEqual(df_out2.loc[1, 'city'], 'L-A') # Not changed

    def test_clean_replace_value_list(self):
        df_out, err = process_clean({'action': 'replace_value', 'column': 'city', 'old_values': ['NY', 'LA'], 'new_value': 'Coast'}, self.df.copy())
        self.assertIsNone(err)
        self.assertEqual(df_out.loc[0, 'city'], 'Coast')
        self.assertEqual(df_out.loc[1, 'city'], 'Coast')

    def test_clean_convert_alphanumeric(self):
        df_dirty = self.df.copy()
        df_dirty['code'] = ['ABC12', 'XYZ34', '123A', 'B56', '78', '90', 'A', '', 'B', 'C']
        df_out, err = process_clean({'action': 'convert_alphanumeric', 'column': 'code'}, df_dirty)
        self.assertIsNone(err)
        self.assertEqual(df_out.loc[0, 'code'], 12)
        self.assertEqual(df_out.loc[2, 'code'], 123)

    def test_clean_convert_alphanumeric_decimals_and_signs(self):
        df_dirty = pd.DataFrame({'val': ['-12.34A', 'B5.5', '1,000.50', 'C-10']})
        df_out, err = process_clean({'action': 'convert_alphanumeric', 'column': 'val'}, df_dirty)
        self.assertIsNone(err)
        self.assertEqual(df_out.loc[0, 'val'], -12.34)
        self.assertEqual(df_out.loc[1, 'val'], 5.5)
        # Note: '1,000.50' -> '1000.50' (Wait, comma is not matched by `[^\d.-]`, so comma gets stripped! Good.)
        self.assertEqual(df_out.loc[2, 'val'], 1000.50)
        self.assertEqual(df_out.loc[3, 'val'], -10.0)

    def test_clean_convert_type_float_and_int(self):
        df_dirty = self.df.copy()
        df_dirty['int_col'] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']
        df_dirty['float_col'] = ['1.1', '2.2', '3.3', '4.4', '5.5', '6.6', '7.7', '8.8', '9.9', '10.0']
        df_out, err = process_clean({'action': 'convert_type', 'column': 'int_col'}, df_dirty)
        self.assertIsNone(err)
        self.assertTrue(pd.api.types.is_integer_dtype(df_out['int_col']))
        
        df_out2, err2 = process_clean({'action': 'convert_type', 'column': 'float_col'}, df_dirty)
        self.assertIsNone(err2)
        self.assertTrue(pd.api.types.is_float_dtype(df_out2['float_col']))

    def test_clean_rename_and_drop(self):
        df_out, err = process_clean({'action': 'rename_column', 'column': 'city', 'new_name': 'location'}, self.df.copy())
        self.assertIsNone(err)
        self.assertIn('location', df_out.columns)

        df_out2, err2 = process_clean({'action': 'drop_columns', 'columns': ['city', 'joined']}, self.df.copy())
        self.assertIsNone(err2)
        self.assertNotIn('city', df_out2.columns)
        self.assertNotIn('joined', df_out2.columns)

    def test_clean_get_unique_chars(self):
        df_out, err, chars = process_clean({'action': 'get_unique_chars', 'column': 'joined'}, self.df.copy())
        self.assertIsNone(err)
        self.assertIn('y', chars)
        self.assertIn('n', chars)

        # with class filtering
        df_out2, err2, chars2 = process_clean({'action': 'get_unique_chars', 'column': 'joined', 'class_value': 'yes'}, self.df.copy())
        self.assertIsNone(err2)
        self.assertEqual(sorted(chars2), sorted(['y', 'e', 's']))

    def test_filtering_options(self):
        # Numeric only min
        p1 = {'filters': [{'column': 'salary', 'type': 'numeric', 'min_val': 80000}]}
        df_out1, err1 = process_filter(p1, self.df.copy())
        self.assertIsNone(err1)
        self.assertEqual(df_out1['salary'].min(), 80000)

        # Numeric only max
        p2 = {'filters': [{'column': 'salary', 'type': 'numeric', 'max_val': 70000}]}
        df_out2, err2 = process_filter(p2, self.df.copy())
        self.assertIsNone(err2)
        self.assertEqual(df_out2['salary'].max(), 70000)

        # Date filtering from and to
        p3 = {'filters': [{'column': 'date', 'type': 'date', 'from_date': '2023-03-01', 'to_date': '2023-06-01'}]}
        df_out3, err3 = process_filter(p3, self.df.copy())
        self.assertIsNone(err3)
        self.assertEqual(len(df_out3), 4)

    def test_get_column_filter_info_types(self):
        df_test = self.df.copy()
        df_test['datetime_col'] = pd.to_datetime(df_test['date'])
        info = get_column_filter_info(df_test)
        cols = {x['column']: x for x in info}
        self.assertIn('id', cols)
        self.assertIn('salary', cols)
        self.assertIn('city', cols)
        self.assertEqual(cols['salary']['type'], 'numeric')
        self.assertEqual(cols['city']['type'], 'categorical')

    def test_preprocessing_null_handling_all_methods(self):
        methods = ['Remove', 'Mean', 'Median', 'Mode', 'Forward Fill', 'Backward Fill', 'Interpolation', 'Manual Filling', 'Random Filling']
        for m in methods:
            payload = {'action': 'null_handle', 'column': 'age', 'method': m, 'manual_value': 29.0}
            df_out, err = process_preprocess(payload, self.df.copy())
            self.assertIsNone(err, f"Null handling method {m} failed")
            if m != 'Remove':
                self.assertFalse(df_out['age'].isnull().any())
            else:
                self.assertEqual(len(df_out), 8)

    def test_preprocessing_null_handling_categorical(self):
        df_null_cat = self.df.copy()
        df_null_cat.loc[0, 'city'] = np.nan
        payload = {'action': 'null_handle_categorical', 'column': 'city', 'fill_value': 'Unknown'}
        df_out, err = process_preprocess(payload, df_null_cat)
        self.assertIsNone(err)
        self.assertEqual(df_out.loc[0, 'city'], 'Unknown')

    def test_preprocessing_null_handling_all_nulls(self):
        df_all_null = pd.DataFrame({'age': [np.nan, np.nan, np.nan]})
        payload = {'action': 'null_handle', 'column': 'age', 'method': 'Mode'}
        df_out, err = process_preprocess(payload, df_all_null.copy())
        self.assertIsNone(err)
        self.assertTrue(df_out['age'].isnull().all())

    def test_preprocessing_encoding_all_methods(self):
        methods = ['One-hot Encoding', 'Ordinal Encoding', 'Label Encoding', 'Target Encoding', 'Binary Encoding', 'Frequency Encoding']
        for m in methods:
            payload = {'action': 'encode', 'method': m, 'columns': ['city'], 'target_column': 'salary'}
            df_out, err, mappings = process_preprocess(payload, self.df.copy())
            self.assertIsNone(err, f"Encoding method {m} failed")
            self.assertGreater(len(mappings), 0)

    def test_preprocessing_normalization_all_methods(self):
        methods = ['unity_based', 'standardisation', 'mean_norm', 'custom_norm']
        for m in methods:
            payload = {'action': 'normalize', 'column': 'salary', 'method': m, 'custom_min': 5, 'custom_max': 10}
            df_out, err = process_preprocess(payload, self.df.copy())
            self.assertIsNone(err, f"Normalization method {m} failed")
            self.assertIn('salary_normalized', df_out.columns)

    def test_preprocessing_outlier_handling(self):
        df_outlier = self.df.copy()
        df_outlier.loc[0, 'salary'] = 500000.0  # Outlier
        
        det_methods = ['IQR', 'Zscore']
        hand_methods = ['Cap the Outlier', 'Remove the Outlier', 'Median Value Imputation', 'Mean Value Imputation']
        
        for det in det_methods:
            for hand in hand_methods:
                payload = {
                    'action': 'outlier',
                    'column': 'salary',
                    'detection_method': det,
                    'handling_method': hand,
                    'group_column': 'joined'
                }
                df_out, err = process_preprocess(payload, df_outlier.copy())
                self.assertIsNone(err, f"Outlier handling {det} + {hand} failed")

    def test_preprocessing_visualizations(self):
        viz_types = [
            ('heatmap', {}),
            ('histogram', {'x': 'salary'}),
            ('boxplot', {'y': 'salary'}),
            ('scatter', {'x': 'age', 'y': 'salary'}),
            ('pie', {'categorical_column': 'city'}),
            ('distribution', {'column': 'salary'})
        ]
        for vtype, params in viz_types:
            payload = {'action': 'visualize', 'viz_type': vtype, **params}
            df_out, err, data = process_preprocess(payload, self.df.copy())
            self.assertIsNone(err, f"Visualization {vtype} failed")
            self.assertIsNotNone(data)

    def test_train_classification_all_models(self):
        models = [
            'Random Forest', 'Support Vector', 'Logistic Regression',
            'Decision Tree', 'Gradient Boosting', 'KNN', 'Neural Network', 'Naive Bayes'
        ]
        df_train = pd.DataFrame({
            'feat1': [1.0, 2.0, 1.5, 3.0, 4.0, 3.5, 1.1, 2.9, 3.8, 1.2]*3,
            'feat2': [3.0, 4.0, 3.5, 1.0, 2.0, 1.5, 3.1, 1.2, 2.1, 3.2]*3,
            'target': ['A', 'A', 'A', 'B', 'B', 'B', 'A', 'B', 'B', 'A']*3
        })
        for m in models:
            payload = {
                'target_column': 'target',
                'selected_features': ['feat1', 'feat2'],
                'test_size': 30,
                'problem_type': 'Classification',
                'selected_models': {m: {}}
            }
            results, err = process_train(payload, df_train)
            self.assertIsNone(err, f"Classification model {m} training failed")
            self.assertIn(m, results)

    def test_train_regression_all_models(self):
        models = [
            'Random Forest', 'Support Vector', 'Linear Regression',
            'Decision Tree', 'Gradient Boosting', 'KNN', 'Ridge', 'Neural Network'
        ]
        df_train = pd.DataFrame({
            'feat1': [1.0, 2.0, 1.5, 3.0, 4.0, 3.5, 1.1, 2.9, 3.8, 1.2]*3,
            'feat2': [3.0, 4.0, 3.5, 1.0, 2.0, 1.5, 3.1, 1.2, 2.1, 3.2]*3,
            'target': [10.0, 20.0, 15.0, 30.0, 40.0, 35.0, 11.0, 29.0, 38.0, 12.0]*3
        })
        for m in models:
            payload = {
                'target_column': 'target',
                'selected_features': ['feat1', 'feat2'],
                'test_size': 30,
                'problem_type': 'Regression',
                'selected_models': {m: {}}
            }
            results, err = process_train(payload, df_train)
            self.assertIsNone(err, f"Regression model {m} training failed")
            self.assertIn(m, results)

    def test_train_get_feature_importance(self):
        df_train = pd.DataFrame({
            'feat1': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
            'feat2': [10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
            'target': [2, 4, 6, 8, 10, 12, 14, 16, 18, 20]
        })
        payload = {
            'action': 'get_feature_importance',
            'target_column': 'target'
        }
        res, err, importance = process_train(payload, df_train)
        self.assertIsNone(err)
        self.assertGreater(len(importance), 0)

    def test_predict_single_and_batch_exhaustive(self):
        df_train = pd.DataFrame({
            'feat1': [1.0, 2.0, 1.5, 3.0, 4.0, 3.5, 1.1, 2.9, 3.8, 1.2]*3,
            'feat2': [3.0, 4.0, 3.5, 1.0, 2.0, 1.5, 3.1, 1.2, 2.1, 3.2]*3,
            'target': ['A', 'A', 'A', 'B', 'B', 'B', 'A', 'B', 'B', 'A']*3
        })
        model_path, err = save_model_for_deployment(
            df_train, 'target', ['feat1', 'feat2'], 'Logistic Regression', {}, 'Classification', self.temp_dir
        )
        self.assertIsNone(err)

        payload = {
            'action': 'single',
            'selected_features': ['feat1', 'feat2'],
            'feature_values': {'feat1': '1.2', 'feat2': '3.1'}
        }
        res, err_pred = process_predict(payload, model_path)
        self.assertIsNone(err_pred)
        self.assertIn('prediction', res)
        self.assertIsNotNone(res['probabilities'])

        csv_data = "feat1,feat2\n1.2,3.1\n3.5,1.5\n"
        payload_batch = {
            'action': 'batch',
            'selected_features': ['feat1', 'feat2'],
            'csv_content': csv_data
        }
        res_batch, err_batch = process_predict(payload_batch, model_path)
        self.assertIsNone(err_batch)
        self.assertIn("Prediction", res_batch)

    # ──────────────────────────────────────────────────────────────────────────
    # 5. POLLING & API ROUTE TESTS
    # ──────────────────────────────────────────────────────────────────────────

    @patch('main.jobs_col')
    def test_api_routes(self, mock_jobs_col):
        # Health Route
        res = self.app_client.get('/health')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json()['status'], 'ok')

        # Trigger process - not found
        mock_jobs_col.find_one.return_value = None
        res_trigger = self.app_client.post('/process', json={'job_id': '6521a00f89d3a123456789ab'})
        self.assertEqual(res_trigger.status_code, 404)

        # Trigger process - invalid payload
        res_invalid = self.app_client.post('/process', json={})
        self.assertEqual(res_invalid.status_code, 400)

        # Trigger process - success (mock pending job)
        from bson import ObjectId
        mock_jobs_col.find_one.return_value = {'_id': ObjectId('6521a00f89d3a123456789ab'), 'type': 'clean', 'status': 'pending'}
        res_success = self.app_client.post('/process', json={'job_id': '6521a00f89d3a123456789ab'})
        self.assertEqual(res_success.status_code, 200)

    @patch('main.dispatch_job')
    @patch('main.jobs_col')
    def test_poll_jobs(self, mock_jobs_col, mock_dispatch):
        # Mock find_one_and_update to return a job once, then raise an exception to exit polling loop in test
        mock_job = {'_id': ObjectId('6521a00f89d3a123456789ab'), 'type': 'clean'}
        mock_jobs_col.find_one_and_update.side_effect = [mock_job, KeyboardInterrupt("Stop loop")]

        # Run poll_jobs expecting KeyboardInterrupt to stop the infinite loop
        with self.assertRaises(KeyboardInterrupt):
            poll_jobs()

        # Check that dispatch_job was started in thread or called
        mock_dispatch.assert_called_once_with(mock_job)

    def test_calculate_test_metrics(self):
        from processors.predict import calculate_test_metrics
        # Create regression dataset
        reg_df = pd.DataFrame({
            'feat1': [10.0, 20.0, 30.0, 40.0, 50.0, 60.0, 70.0, 80.0, 90.0, 100.0],
            'feat2': [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0],
            'target': [15.0, 25.0, 35.0, 45.0, 55.0, 65.0, 75.0, 85.0, 95.0, 105.0]
        })
        result, err = calculate_test_metrics(
            deployment_data=None,
            df=reg_df,
            target_column='target',
            selected_features=['feat1', 'feat2'],
            test_size=30,
            model_name='Linear Regression'
        )
        self.assertIsNone(err)
        self.assertIsNotNone(result)
        self.assertIn('metrics', result)
        self.assertIn('scatter', result)
        metrics = result['metrics']
        self.assertIn('mean_actual', metrics)
        self.assertIn('mean_predicted', metrics)
        self.assertIn('mae', metrics)
        self.assertIn('median_absolute_error', metrics)
        self.assertIn('max_error', metrics)
        # Check actual vs predicted scatter data
        scatter = result['scatter']
        self.assertIn('actual', scatter)
        self.assertIn('predicted', scatter)
        self.assertEqual(len(scatter['actual']), len(scatter['predicted']))
        self.assertGreater(len(scatter['actual']), 0)

    def test_predict_test_metrics_route(self):
        csv_path = os.path.join(self.temp_dir, "reg_test.csv")
        reg_df = pd.DataFrame({
            'x1': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
            'y_val': [2.1, 3.9, 6.2, 7.8, 10.1, 12.0, 14.2, 15.9, 18.1, 20.2]
        })
        reg_df.to_csv(csv_path, index=False)

        res = self.app_client.post('/predict/test-metrics', json={
            'dataset_path': csv_path,
            'target_column': 'y_val',
            'selected_features': ['x1'],
            'model_name': 'Linear Regression',
            'test_size': 30
        })
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertTrue(data['success'])
        self.assertIn('result', data)
        self.assertIn('metrics', data['result'])
        self.assertIn('scatter', data['result'])
        self.assertIn('mean_actual', data['result']['metrics'])
        self.assertIn('mean_predicted', data['result']['metrics'])
        self.assertIn('mae', data['result']['metrics'])
        self.assertIn('median_absolute_error', data['result']['metrics'])
        self.assertIn('max_error', data['result']['metrics'])

    def test_auto_preprocess_pipeline(self):
        from processors.auto_preprocess import process_auto_preprocess
        raw_df = pd.DataFrame({
            'patient_id': [101, 102, 103, 104, 105, 106, 107, 108, 108], # duplicate row 108
            'constant_col': ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
            'age': [25.0, 30.0, np.nan, 40.0, 35.0, 50.0, 200.0, 45.0, 45.0], # 200 outlier, NaN
            'gender': ['M', 'F', 'M', np.nan, 'F', 'M', 'F', 'M', 'M'], # NaN
            'blood_pressure': [120.0, 130.0, 125.0, 140.0, 115.0, 150.0, 135.0, 128.0, 128.0],
            'AKI_Stage': ['Stage 1', 'Stage 2', 'Stage 1', 'Stage 3', 'Stage 1', 'Stage 2', 'Stage 3', 'Stage 1', 'Stage 1']
        })

        payload = {
            'target_column': 'AKI_Stage',
            'problem_type': 'Classification'
        }

        df_out, err, summary = process_auto_preprocess(payload, raw_df)
        self.assertIsNone(err)
        self.assertIsNotNone(df_out)
        self.assertIsNotNone(summary)

        # 1. Duplicate row should be dropped (9 -> 8)
        self.assertEqual(len(df_out), 8)

        # 2. Constant column & patient_id column should be dropped
        self.assertNotIn('constant_col', df_out.columns)
        self.assertNotIn('patient_id', df_out.columns)

        # 3. Target column should be preserved
        self.assertIn('AKI_Stage', df_out.columns)

        # 4. Gender should be encoded to numeric
        self.assertTrue(pd.api.types.is_numeric_dtype(df_out['gender']))

        # 5. Missing values in age and gender should be imputed (0 NaNs)
        self.assertEqual(df_out.isnull().sum().sum(), 0)

        # 6. Operations summary should contain detailed steps
        self.assertIn('operations', summary)
        self.assertGreater(len(summary['operations']), 3)

    @patch('main.update_job')
    @patch('main.save_dataset')
    @patch('main.update_project_modified_path')
    @patch('main.update_project_encoding_mappings')
    @patch('main.read_dataset')
    def test_auto_preprocess_job(self, mock_read, mock_enc, mock_mod, mock_save, mock_update):
        from main import process_auto_preprocess_job
        mock_df = pd.DataFrame({
            'x1': [1.0, 2.0, 3.0, 4.0, 5.0],
            'x2': ['cat', 'dog', 'cat', 'dog', 'cat'],
            'target': [0, 1, 0, 1, 0]
        })
        mock_read.return_value = mock_df
        mock_save.return_value = '/fake/path/auto_preprocessed_123.csv'

        payload = {
            'dataset_path': '/fake/path/raw.csv',
            'user_id': str(ObjectId()),
            'project_id': str(ObjectId()),
            'target_column': 'target',
            'problem_type': 'Classification'
        }

        process_auto_preprocess_job('6521a00f89d3a123456789ab', payload)
        self.assertTrue(mock_update.called)
        # Check that job completed with status 100
        mock_update.assert_any_call('6521a00f89d3a123456789ab', 'completed', progress=100, result=unittest.mock.ANY)

if __name__ == '__main__':
    unittest.main()
