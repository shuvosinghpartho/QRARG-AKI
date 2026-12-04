const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Job = require('../models/Job');
const User = require('../models/User');
const axios = require('axios');

const PYTHON_WORKER_URL = process.env.PYTHON_WORKER_URL || 'http://localhost:8000';

// POST /api/jobs — create a new job
router.post('/', auth, async (req, res) => {
    try {
        const { type, project_id, payload } = req.body;
        if (!type || !project_id || !payload) {
            return res.status(400).json({ message: 'type, project_id, and payload are required' });
        }

        const validTypes = ['clean', 'filter', 'preprocess', 'train', 'predict', 'auto_preprocess'];
        if (!validTypes.includes(type)) {
            return res.status(400).json({ message: `Invalid job type. Must be one of: ${validTypes.join(', ')}` });
        }

        // Get dataset paths for payload
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const project = user.projects.id(project_id);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        const targetDatasetPath = (project.active_dataset === 'raw')
            ? project.raw_dataset_path
            : (project.modified_dataset_path || project.saved_modified_dataset_path || project.raw_dataset_path);

        const job = new Job({
            type,
            status: 'pending',
            user_id: req.userId,
            project_id,
            payload: {
                ...payload,
                dataset_path: targetDatasetPath,
                raw_dataset_path: project.raw_dataset_path,
                problem_type: project.problem_type,
                user_id: req.userId,
                project_id
            }
        });
        await job.save();

        // Trigger Python worker asynchronously
        triggerWorker(job._id.toString()).catch(err => console.error('Worker trigger error:', err.message));

        res.status(201).json({ job_id: job._id, status: job.status });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/jobs/:id — get job status and result
router.get('/:id', auth, async (req, res) => {
    try {
        const job = await Job.findOne({ _id: req.params.id, user_id: req.userId });
        if (!job) return res.status(404).json({ message: 'Job not found' });

        res.json({
            job_id: job._id,
            type: job.type,
            status: job.status,
            progress: job.progress,
            result: job.result,
            error: job.error,
            created_at: job.created_at,
            updated_at: job.updated_at
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/jobs/project/:projectId — list jobs for a project
router.get('/project/:projectId', auth, async (req, res) => {
    try {
        const jobs = await Job.find({ user_id: req.userId, project_id: req.params.projectId })
            .sort({ created_at: -1 })
            .limit(50)
            .select('-payload');
        res.json({ jobs });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// After a job completes with modified CSV, update the project's modified_dataset_path
router.post('/:id/apply', auth, async (req, res) => {
    try {
        const job = await Job.findOne({ _id: req.params.id, user_id: req.userId });
        if (!job) return res.status(404).json({ message: 'Job not found' });
        if (job.status !== 'completed') return res.status(400).json({ message: 'Job not completed yet' });

        if (job.result) {
            const user = await User.findById(req.userId);
            const project = user.projects.id(job.project_id);
            
            if (project) {
                let changed = false;

                if (job.result.modified_path) {
                    project.modified_dataset_path = job.result.modified_path;
                    project.saved_modified_dataset_path = job.result.modified_path;
                    project.active_dataset = 'modified';
                    changed = true;
                }

                // If training job, save run results
                if (job.type === 'train' && job.result.run_name && job.result.run_data) {
                    if (!project.runs) project.runs = new Map();
                    if (project.runs instanceof Map) {
                        project.runs.set(job.result.run_name, job.result.run_data);
                    } else {
                        project.runs[job.result.run_name] = job.result.run_data;
                    }
                    project.markModified('runs');
                    changed = true;
                }

                // If deploy job, save deployed model info
                if (job.type === 'train' && job.result.deployed_model) {
                    project.deployed_model = job.result.deployed_model;
                    changed = true;
                }

                if (changed) {
                    await user.save();
                }
            }
        }

        res.json({ message: 'Applied', result: job.result });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/jobs/:projectId/predict
router.post('/:projectId/predict', auth, async (req, res) => {
    try {
        const { model_name, features, action = 'single', csv_content } = req.body;
        const project_id = req.params.projectId;

        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const project = user.projects.id(project_id);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        const job = new Job({
            type: 'predict',
            status: 'pending',
            user_id: req.userId,
            project_id,
            payload: {
                action,
                feature_values: features,
                csv_content,
                user_id: req.userId,
                project_id,
                model_name,
                dataset_path: project.modified_dataset_path || project.raw_dataset_path,
                target_column: project.deployed_model?.target_column,
                selected_features: project.deployed_model?.selected_features,
                problem_type: project.problem_type
            }
        });
        await job.save();

        triggerWorker(job._id.toString()).catch(err => console.error('Worker trigger error:', err.message));

        res.status(201).json({ job_id: job._id, status: job.status });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

async function triggerWorker(jobId) {
    try {
        await axios.post(`${PYTHON_WORKER_URL}/process`, { job_id: jobId }, { timeout: 5000 });
    } catch (err) {
        // Worker might not be up yet, it will pick up via polling
        console.log(`Worker notification failed for job ${jobId}: ${err.message}`);
    }
}

module.exports = router;
