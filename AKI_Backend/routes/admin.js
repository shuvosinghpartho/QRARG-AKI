const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
const Admin = require('../models/Admin');
const User = require('../models/User');

// Dedicated Admin Authentication Middleware
const adminAuth = (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];
        if (!token) return res.status(401).json({ message: 'No token provided' });

        jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
            if (err) return res.status(401).json({ message: 'Invalid or expired token' });
            req.userId = decoded.userId;
            req.isAdmin = true;
            req.userRole = decoded.role || 'admin';
            next();
        });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
};

// Initialize admin settings if not exists
async function ensureAdmin() {
    let existing = await Admin.findOne();
    if (!existing) {
        const hashedPw = await bcrypt.hash('admin', 10);
        existing = await Admin.create({ username: 'admin', password: hashedPw });
    }
    return existing;
}

// POST /api/admin/login — direct admin login
router.post('/login', async (req, res) => {
    try {
        const identifier = (req.body.username || req.body.email || '').trim().toLowerCase();
        const password = req.body.password;

        if (!identifier || !password) {
            return res.status(400).json({ message: 'Username/email and password required' });
        }

        const admin = await ensureAdmin();
        const valid = await bcrypt.compare(password, admin.password);
        if (!valid) {
            return res.status(401).json({ message: 'Invalid administrator credentials' });
        }

        const token = jwt.sign(
            { userId: admin._id, role: 'admin', isAdmin: true },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            token,
            user: {
                id: admin._id,
                email: 'admin@aki.com',
                username: admin.username,
                role: 'admin',
                isAdmin: true,
                first_name: 'Super',
                last_name: 'Admin'
            }
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/admin/settings — public endpoint for login_text, announcement, plans
router.get('/settings', async (req, res) => {
    try {
        const admin = await ensureAdmin();
        res.json({
            announcement: admin.announcement,
            login_text: admin.login_text,
            developer_info: admin.developer_info,
            plans: admin.plans,
            free_project: admin.free_project
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT /api/admin/settings — update settings (protected)
router.put('/settings', adminAuth, async (req, res) => {
    try {
        const admin = await ensureAdmin();
        const { announcement, login_text, developer_info, plans, free_project } = req.body;

        if (announcement !== undefined) admin.announcement = announcement;
        if (login_text !== undefined) admin.login_text = login_text;
        if (developer_info !== undefined) admin.developer_info = developer_info;
        if (plans !== undefined) admin.plans = plans;
        if (free_project !== undefined) admin.free_project = free_project;

        await admin.save();

        const io = req.app.get('io');
        if (io) {
            io.emit('settingsUpdated', {
                announcement: admin.announcement,
                login_text: admin.login_text,
                developer_info: admin.developer_info,
                plans: admin.plans,
                free_project: admin.free_project
            });
        }

        res.json({ message: 'Settings updated', admin });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/admin/users — get all users (protected admin)
router.get('/users', adminAuth, async (req, res) => {
    try {
        const users = await User.find().select('-password').sort({ createdAt: -1 });

        // Enrich projects with dataset metadata if available
        const enrichedUsers = users.map(u => {
            const uObj = u.toObject();
            if (uObj.projects && uObj.projects.length > 0) {
                uObj.projects = uObj.projects.map(p => {
                    const dsPath = p.modified_dataset_path || p.raw_dataset_path;
                    if (dsPath) {
                        const fileName = path.basename(dsPath);
                        let fileSizeStr = '';
                        try {
                            if (fs.existsSync(dsPath)) {
                                const stat = fs.statSync(dsPath);
                                fileSizeStr = stat.size > 1048576 
                                    ? (stat.size / 1048576).toFixed(2) + ' MB'
                                    : (stat.size / 1024).toFixed(1) + ' KB';
                            }
                        } catch (e) {}
                        p.dataset = {
                            name: fileName,
                            filename: fileName,
                            size: fileSizeStr,
                            type: p.problem_type ? `${p.problem_type} tabular` : 'Tabular dataset'
                        };
                    }
                    return p;
                });
            }
            return uObj;
        });

        res.json({ users: enrichedUsers, total: enrichedUsers.length });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT /api/admin/users/:id/projects — add project slots to user
router.put('/users/:id/projects', adminAuth, async (req, res) => {
    try {
        const { add_projects } = req.body;
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const added = Number(add_projects) || 0;
        if (!user.usage) user.usage = {};
        user.usage.no_of_projects = (user.usage.no_of_projects || 0) + added;
        await user.save();

        // Real-time notify user client
        const io = req.app.get('io');
        if (io) {
            io.emit('userSlotsUpdated', {
                userId: user._id,
                email: user.email,
                projects_granted: added,
                no_of_projects: user.usage.no_of_projects,
                timestamp: new Date()
            });
        }

        res.json({ message: 'Updated', no_of_projects: user.usage.no_of_projects });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT /api/admin/users/:id/ban — ban or unban user
router.put('/users/:id/ban', adminAuth, async (req, res) => {
    try {
        const { is_banned } = req.body;
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        user.is_banned = Boolean(is_banned);
        await user.save();

        res.json({
            message: `User ${user.is_banned ? 'banned' : 'unbanned'} successfully`,
            is_banned: user.is_banned
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/admin/users/:userId/projects/:projectId/download-dataset — download dataset file
router.get('/users/:userId/projects/:projectId/download-dataset', adminAuth, async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const project = user.projects.id(req.params.projectId);
        if (!project) return res.status(404).json({ message: 'Project not found' });

        let filePath = project.modified_dataset_path || project.raw_dataset_path;
        if (!filePath) {
            return res.status(404).json({ message: 'Dataset file not found for this project' });
        }

        if (!fs.existsSync(filePath)) {
            const relPath = path.resolve(__dirname, '..', filePath);
            if (fs.existsSync(relPath)) {
                filePath = relPath;
            } else {
                const filename = path.basename(filePath);
                const uploadPath = path.resolve(__dirname, '..', 'uploads', req.params.userId, filename);
                if (fs.existsSync(uploadPath)) {
                    filePath = uploadPath;
                } else {
                    return res.status(404).json({ message: 'Dataset file not found on disk' });
                }
            }
        }

        const filename = path.basename(filePath);
        res.download(filePath, filename);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// DELETE /api/admin/users/:id — delete user
router.delete('/users/:id', adminAuth, async (req, res) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json({ message: 'User deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Helper to find payment history entry by _id, tx_id, or numeric index
function findPaymentEntry(user, rawIdentifier) {
    if (!user || !user.payment_history || user.payment_history.length === 0) return { entry: null, index: -1 };
    
    const identifier = decodeURIComponent(String(rawIdentifier || '')).trim();

    // 1. Try _id match
    let idx = user.payment_history.findIndex(p => p._id && p._id.toString() === identifier);
    if (idx !== -1) return { entry: user.payment_history[idx], index: idx };

    // 2. Try tx_id match — prioritize pending requests if duplicates exist
    idx = user.payment_history.findIndex(p => p.tx_id && p.tx_id.trim() === identifier && (p.status === 'pending' || !p.request_handled));
    if (idx !== -1) return { entry: user.payment_history[idx], index: idx };

    idx = user.payment_history.findIndex(p => p.tx_id && p.tx_id.trim() === identifier);
    if (idx !== -1) return { entry: user.payment_history[idx], index: idx };

    // 3. Fallback to numeric index
    const num = Number(identifier);
    if (!isNaN(num) && num >= 0 && num < user.payment_history.length) {
        return { entry: user.payment_history[num], index: num };
    }

    // 4. Safe fallback: if identifier was 'pending' or couldn't match, return first pending entry
    idx = user.payment_history.findIndex(p => p.status === 'pending' || (!p.request_handled && p.status !== 'rejected'));
    if (idx !== -1) return { entry: user.payment_history[idx], index: idx };

    return { entry: null, index: -1 };
}

// PUT /api/admin/payment-requests/:userId/:index/approve
router.put('/payment-requests/:userId/:index/approve', adminAuth, async (req, res) => {
    try {
        const { projects } = req.body;
        const user = await User.findById(req.params.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const { entry, index } = findPaymentEntry(user, req.params.index);
        if (!entry) return res.status(404).json({ message: 'Payment entry not found' });

        const grantedSlots = (Number(projects) > 0) ? Number(projects) : (entry.projects || 1);

        entry.request_handled = true;
        entry.status = 'approved';
        entry.date_of_access = new Date();
        entry.projects = grantedSlots;
        
        if (!user.usage) user.usage = {};
        user.usage.no_of_projects = (user.usage.no_of_projects || 0) + grantedSlots;

        // Ensure all payment entries have an _id
        (user.payment_history || []).forEach(p => {
            if (!p._id) p._id = new mongoose.Types.ObjectId();
        });

        await user.save();

        // Real-time notify all admin & user clients
        const io = req.app.get('io');
        if (io) {
            io.emit('paymentApproved', {
                userId: user._id,
                email: user.email,
                requestId: entry._id || req.params.index,
                tx_id: entry.tx_id,
                projects_granted: grantedSlots,
                no_of_projects: user.usage.no_of_projects,
                timestamp: new Date()
            });
        }

        res.json({ message: 'Approved', no_of_projects: user.usage.no_of_projects, entry });
    } catch (err) {
        console.error('Approve payment error:', err);
        res.status(500).json({ message: err.message });
    }
});

// PUT /api/admin/payment-requests/:userId/:index/reject
router.put('/payment-requests/:userId/:index/reject', adminAuth, async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const { entry, index } = findPaymentEntry(user, req.params.index);
        if (!entry) return res.status(404).json({ message: 'Payment entry not found' });

        entry.request_handled = true;
        entry.status = 'rejected';
        entry.date_of_access = null;

        // Ensure all payment entries have an _id
        (user.payment_history || []).forEach(p => {
            if (!p._id) p._id = new mongoose.Types.ObjectId();
        });

        await user.save();

        // Real-time notify all admin & user clients
        const io = req.app.get('io');
        if (io) {
            io.emit('paymentRejected', {
                userId: user._id,
                email: user.email,
                requestId: entry._id || req.params.index,
                tx_id: entry.tx_id,
                timestamp: new Date()
            });
        }

        res.json({ message: 'Rejected', entry });
    } catch (err) {
        console.error('Reject payment error:', err);
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;

