const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const { v4: uuidv4 } = require('uuid');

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
            io.emit('projectCreated', {
                project: savedProject,
                user: {
                    _id: user._id,
                    email: user.email,
                    name: user.name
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

module.exports = router;
