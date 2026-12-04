const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const csv = require('csv-parse/sync');
const xlsx = require('xlsx');
const auth = require('../middleware/auth');
const User = require('../models/User');

// Configure multer storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = path.join(__dirname, '..', 'uploads', req.userId || 'temp');
        fs.mkdirSync(uploadDir, { recursive: true });
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, unique + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 200 * 1024 * 1024 }, // 200MB
    fileFilter: (req, file, cb) => {
        const allowed = ['.csv', '.xlsx', '.xls'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowed.includes(ext)) cb(null, true);
        else cb(new Error('Only CSV and Excel files are allowed'));
    }
});

// Helper: read file from path, return { columns, rows, total }
function readFile(filePath) {
    const ext = path.extname(filePath).toLowerCase();

    if (ext === '.csv') {
        const content = fs.readFileSync(filePath, 'utf-8');
        const records = csv.parse(content, {
            columns: true,
            skip_empty_lines: true,
            relax_column_count: true,
            trim: true
        });
        const columns = records.length > 0 ? Object.keys(records[0]) : [];
        return { columns, rows: records, total: records.length };
    } else if (ext === '.xlsx' || ext === '.xls') {
        const workbook = xlsx.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const records = xlsx.utils.sheet_to_json(worksheet);
        const columns = records.length > 0 ? Object.keys(records[0]) : [];
        return { columns, rows: records, total: records.length };
    } else {
        throw new Error('Unsupported file format');
    }
}

// Helper: paginate rows array
function paginate(rows, page, pageSize) {
    const p = Math.max(1, parseInt(page) || 1);
    const ps = Math.min(1000, Math.max(1, parseInt(pageSize) || 100));
    const start = (p - 1) * ps;
    const end = start + ps;
    return {
        rows: rows.slice(start, end),
        page: p,
        page_size: ps,
        total_pages: Math.ceil(rows.length / ps)
    };
}

// POST /api/data/upload — upload CSV and attach to project
router.post('/upload', auth, upload.single('file'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
        const { project_id } = req.body;
        if (!project_id) return res.status(400).json({ message: 'project_id is required' });

        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const project = user.projects.id(project_id);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        const filePath = req.file.path;
        project.raw_dataset_path = filePath;
        project.modified_dataset_path = filePath; // initially same as raw
        project.saved_modified_dataset_path = null;
        project.active_dataset = 'raw';
        project.intermediate_state = {};

        await user.save();

        const { columns, rows, total } = readFile(filePath);
        res.json({
            message: 'File uploaded successfully',
            filename: req.file.originalname,
            file_path: filePath,
            columns,
            preview: rows.slice(0, 20),
            total_rows: total
        });
    } catch (err) {
        console.error('Upload error:', err);
        res.status(500).json({ message: err.message });
    }
});

// POST /api/data/:projectId/select-dataset — select and activate raw vs modified dataset
router.post('/:projectId/select-dataset', auth, async (req, res) => {
    try {
        const { dataset_type } = req.body;
        if (!dataset_type || !['raw', 'modified'].includes(dataset_type)) {
            return res.status(400).json({ message: "dataset_type must be either 'raw' or 'modified'" });
        }

        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const project = user.projects.id(req.params.projectId);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        if (!project.raw_dataset_path || !fs.existsSync(project.raw_dataset_path)) {
            return res.status(404).json({ message: 'Raw dataset not found. Please upload a file first.' });
        }

        if (dataset_type === 'raw') {
            // Backup current modified dataset path if it represents modifications
            if (project.modified_dataset_path && 
                project.modified_dataset_path !== project.raw_dataset_path && 
                fs.existsSync(project.modified_dataset_path)) {
                project.saved_modified_dataset_path = project.modified_dataset_path;
            }
            // Reset active modified dataset path to original raw dataset
            project.modified_dataset_path = project.raw_dataset_path;
            project.active_dataset = 'raw';
            // Clear outdated intermediate states
            project.intermediate_state = {};
            await user.save();

            const { columns, rows, total } = readFile(project.raw_dataset_path);
            return res.json({
                message: 'Raw dataset loaded successfully across all pages. Previous modifications reset.',
                active_dataset: 'raw',
                columns,
                rows,
                total_rows: total
            });
        } else {
            // Modified dataset requested
            let modPath = project.saved_modified_dataset_path || project.modified_dataset_path;
            if (!modPath || !fs.existsSync(modPath)) {
                modPath = project.raw_dataset_path;
            }

            project.modified_dataset_path = modPath;
            project.active_dataset = 'modified';
            await user.save();

            const { columns, rows, total } = readFile(modPath);
            return res.json({
                message: 'Modified dataset restored with previous modifications intact.',
                active_dataset: 'modified',
                columns,
                rows,
                total_rows: total
            });
        }
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/data/:projectId/raw — get raw dataset (paginated)
// Query params: page (default 1), page_size (default 100, max 1000)
router.get('/:projectId/raw', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const project = user.projects.id(req.params.projectId);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        if (!project.raw_dataset_path || !fs.existsSync(project.raw_dataset_path)) {
            return res.status(404).json({ message: 'Raw dataset not found. Please upload a file first.' });
        }

        const { columns, rows, total } = readFile(project.raw_dataset_path);
        res.json({ columns, rows, total_rows: total });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/data/:projectId/modified — get modified dataset (paginated)
// Query params: page (default 1), page_size (default 100, max 1000)
router.get('/:projectId/modified', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const project = user.projects.id(req.params.projectId);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        // If user actively selected 'raw', return the raw dataset
        const dataPath = (project.active_dataset === 'raw')
            ? project.raw_dataset_path
            : (project.modified_dataset_path || project.saved_modified_dataset_path || project.raw_dataset_path);

        if (!dataPath || !fs.existsSync(dataPath)) {
            return res.status(404).json({ message: 'Dataset not found. Please upload a file first.' });
        }

        const { columns, rows, total } = readFile(dataPath);
        res.json({ columns, rows, total_rows: total, active_dataset: project.active_dataset || 'modified' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/data/:projectId/save-modified — save modified dataset (CSV string from worker)
router.post('/:projectId/save-modified', auth, async (req, res) => {
    try {
        const { csv_content } = req.body;
        if (!csv_content) return res.status(400).json({ message: 'csv_content is required' });

        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const project = user.projects.id(req.params.projectId);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        // Save to a new modified file path
        const userDir = path.join(__dirname, '..', 'uploads', req.userId);
        fs.mkdirSync(userDir, { recursive: true });
        const modPath = path.join(userDir, `modified_${Date.now()}.csv`);
        fs.writeFileSync(modPath, csv_content, 'utf-8');

        project.modified_dataset_path = modPath;
        project.saved_modified_dataset_path = modPath;
        project.active_dataset = 'modified';
        await user.save();

        const { columns, rows, total } = readFile(modPath);
        res.json({ message: 'Saved', columns, rows, total_rows: total });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/data/:projectId/reset — reset modified_dataset_path back to raw (undo all filters/transforms)
router.post('/:projectId/reset', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const project = user.projects.id(req.params.projectId);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        if (!project.raw_dataset_path || !fs.existsSync(project.raw_dataset_path)) {
            return res.status(404).json({ message: 'Raw dataset not found. Cannot reset.' });
        }

        if (project.modified_dataset_path && 
            project.modified_dataset_path !== project.raw_dataset_path && 
            fs.existsSync(project.modified_dataset_path)) {
            project.saved_modified_dataset_path = project.modified_dataset_path;
        }

        project.modified_dataset_path = project.raw_dataset_path;
        project.active_dataset = 'raw';
        project.intermediate_state = {};
        await user.save();

        const { columns, rows, total } = readFile(project.raw_dataset_path);
        res.json({ message: 'Reset to original dataset', columns, rows, total_rows: total });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/data/:projectId/info — dataset column info (types, null counts, unique counts)
router.get('/:projectId/info', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const project = user.projects.id(req.params.projectId);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        const dataPath = (project.active_dataset === 'raw')
            ? project.raw_dataset_path
            : (project.modified_dataset_path || project.saved_modified_dataset_path || project.raw_dataset_path);

        if (!dataPath || !fs.existsSync(dataPath)) {
            return res.status(404).json({ message: 'Dataset not found' });
        }

        const { columns, rows } = readFile(dataPath);

        // Basic info computation in JS
        const info = columns.map(col => {
            const values = rows.map(r => r[col]);
            const nullCount = values.filter(v => v === '' || v === null || v === undefined || v === 'null' || v === 'NaN').length;
            const nonNullValues = values.filter(v => v !== '' && v !== null && v !== undefined);
            const uniqueValues = [...new Set(nonNullValues.map(String))];

            // Detect type
            const numericCount = nonNullValues.filter(v => !isNaN(Number(v))).length;
            const isNumeric = nonNullValues.length > 0 && numericCount / nonNullValues.length > 0.8;

            // Detect date by column name or content
            const dateNameMatch = /date|time|day|month|year/i.test(col);
            const dateContentMatch = !isNumeric && nonNullValues.slice(0, 10).some(v => !isNaN(Date.parse(String(v))));
            const isDate = dateNameMatch || dateContentMatch;

            let type = 'categorical';
            if (isDate) type = 'date';
            else if (isNumeric) type = 'numeric';

            const dtype = isNumeric ? 'numeric' : 'object';

            let mean = null, median = null, most_frequent = null;
            if (nonNullValues.length > 0) {
                if (isNumeric) {
                    const nums = nonNullValues.map(Number).filter(n => !isNaN(n)).sort((a, b) => a - b);
                    if (nums.length > 0) {
                        mean = nums.reduce((a, b) => a + b, 0) / nums.length;
                        const mid = Math.floor(nums.length / 2);
                        median = nums.length % 2 !== 0 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
                    }
                }
                const counts = {};
                let maxCount = 0;
                for (const v of nonNullValues) {
                    counts[v] = (counts[v] || 0) + 1;
                    if (counts[v] > maxCount) {
                        maxCount = counts[v];
                        most_frequent = v;
                    }
                }
            }

            return {
                column: col,
                type,          // 'numeric' | 'categorical' | 'date'  ← used by FilteringView
                dtype,         // kept for backward compat
                null_count: nullCount,
                unique_count: uniqueValues.length,
                unique_values: uniqueValues.slice(0, 100),
                // numeric bounds
                min: isNumeric ? Math.min(...nonNullValues.map(Number)) : null,
                max: isNumeric ? Math.max(...nonNullValues.map(Number)) : null,
                mean,
                median,
                most_frequent
            };
        });

        res.json({ columns, info, total_rows: rows.length });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
