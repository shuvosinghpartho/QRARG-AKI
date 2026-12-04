const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const { v4: uuidv4 } = require('uuid');
const axios = require('axios');

const PYTHON_WORKER_URL = process.env.PYTHON_WORKER_URL || 'http://localhost:8000';

// GET /api/projects — list all projects for authenticated user
router.get('/', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId).select('projects usage');
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json({ projects: user.projects, no_of_projects: user.usage.no_of_projects });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/projects — create new project
router.post('/', auth, async (req, res) => {
    try {
        const { project_name, description, problem_type } = req.body;
        if (!project_name) return res.status(400).json({ message: 'Project name is required' });

        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        // Check if project name already exists
        const exists = user.projects.find(p => p.project_name === project_name);
        if (exists) return res.status(409).json({ message: 'Project name already exists' });

        // Check usage limit
        if (user.usage.no_of_projects <= 0) {
            return res.status(403).json({ message: 'Project limit reached. Please upgrade your plan.' });
        }

        const newProject = {
            project_name,
            description: description || '',
            problem_type: problem_type || 'Classification',
            runs: {},
            encoding_mappings: {},
            created_at: new Date()
        };

        user.projects.unshift(newProject);
        user.usage.no_of_projects -= 1;
        await user.save();

        const savedProject = user.projects[0];
        
        // Notify admin panel in real-time
        const io = req.app.get('io');
        if (io) {
            const userName = [user.basic?.first_name, user.basic?.last_name].filter(Boolean).join(' ') || user.email;
            io.emit('projectCreated', {
                project: savedProject,
                user: {
                    _id: user._id,
                    email: user.email,
                    name: userName
                },
                timestamp: new Date()
            });
        }

        res.status(201).json({ project: savedProject });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/projects/:projectId — get single project
router.get('/:projectId', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId).select('projects');
        if (!user) return res.status(404).json({ message: 'User not found' });

        const project = user.projects.id(req.params.projectId);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        res.json({ project });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT /api/projects/:projectId — update project metadata
router.put('/:projectId', auth, async (req, res) => {
    try {
        const { description, problem_type } = req.body;
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const project = user.projects.id(req.params.projectId);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        if (description !== undefined) project.description = description;
        if (problem_type !== undefined) project.problem_type = problem_type;

        await user.save();
        res.json({ project });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// DELETE /api/projects/:projectId — delete project
router.delete('/:projectId', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const project = user.projects.id(req.params.projectId);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        project.deleteOne();
        user.usage.no_of_projects += 1; // Restore slot
        await user.save();

        res.json({ message: 'Project deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/projects/:projectId/model/download — download deployed model
router.get('/:projectId/model/download', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId).select('projects');
        if (!user) return res.status(404).json({ message: 'User not found' });

        const project = user.projects.id(req.params.projectId);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        const deployed = project.deployed_model;
        if (!deployed || !deployed.model_path) {
            return res.status(404).json({ message: 'No deployed model found' });
        }

        const fs = require('fs');
        if (!fs.existsSync(deployed.model_path)) {
            return res.status(404).json({ message: 'Model file not found on server' });
        }

        res.download(deployed.model_path);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/projects/:projectId/prediction-stats — calculate prediction statistics and scatter plot data
router.get('/:projectId/prediction-stats', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId).select('projects');
        if (!user) return res.status(404).json({ message: 'User not found' });

        const project = user.projects.id(req.params.projectId);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        let target_col = project.deployed_model?.target_column;
        let selected_feats = project.deployed_model?.selected_features;
        let model_name = req.query.model_name || project.deployed_model?.model_name;
        let test_size = 20;

        const runs = project.runs instanceof Map ? project.runs : new Map(Object.entries(project.runs || {}));
        let run_key = req.query.run || project.deployed_model?.run_name;

        // If no explicit run query, find which run contains model_name or use the latest run
        if (!run_key && runs.size > 0) {
            for (const [rKey, rVal] of runs.entries()) {
                if (rVal && rVal.results && model_name && rVal.results[model_name]) {
                    run_key = rKey;
                    break;
                }
            }
            if (!run_key) {
                run_key = Array.from(runs.keys()).pop();
            }
        }

        const runData = run_key ? runs.get(run_key) : null;
        let modelParams = null;
        let expectedMetrics = null;

        if (runData) {
            if (runData.target_column) target_col = runData.target_column;
            if (runData.selected_features) selected_feats = runData.selected_features;
            if (runData.test_size) test_size = runData.test_size;
            if (!model_name && runData.results) {
                const validModels = Object.keys(runData.results).filter(m => !runData.results[m]?.error);
                if (validModels.length > 0) model_name = validModels[0];
            }
            if (model_name && runData.results?.[model_name]) {
                modelParams = runData.results[model_name].parameters;
                expectedMetrics = runData.results[model_name].results;
            }
        }

        // Check if the run or deployed model already has test_metrics & scatter stored!
        const modelObj = runData?.results?.[model_name] || (project.deployed_model?.model_name === model_name ? project.deployed_model : null);
        if (modelObj?.test_metrics && modelObj?.scatter) {
            const tm = modelObj.test_metrics;
            const resObj = modelObj.results || {};
            return res.json({
                success: true,
                result: {
                    metrics: {
                        mean_actual: tm.mean_actual,
                        mean_predicted: tm.mean_predicted,
                        mae: tm.mae !== undefined ? tm.mae : resObj.mae,
                        median_absolute_error: tm.median_absolute_error,
                        max_error: tm.max_error,
                        r2: tm.r2 !== undefined ? tm.r2 : resObj.r2,
                        rmse: tm.rmse !== undefined ? tm.rmse : resObj.rmse
                    },
                    scatter: modelObj.scatter,
                    sample_count: tm.sample_count || modelObj.scatter.actual?.length || 0,
                    target_column: target_col,
                    model_name: model_name,
                    run_name: run_key,
                    source: 'training_run'
                }
            });
        }

        const payload = {
            user_id: req.userId,
            project_id: req.params.projectId,
            dataset_path: project.modified_dataset_path || project.raw_dataset_path || project.dataset_path,
            target_column: target_col,
            selected_features: selected_feats,
            model_name: model_name,
            run: run_key,
            test_size: test_size,
            model_params: modelParams,
            expected_metrics: expectedMetrics,
            problem_type: project.problem_type
        };

        const response = await axios.post(`${PYTHON_WORKER_URL}/predict/test-metrics`, payload, { timeout: 25000 });
        res.json(response.data);
    } catch (err) {
        if (err.response?.data) {
            return res.status(err.response.status || 400).json(err.response.data);
        }
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
