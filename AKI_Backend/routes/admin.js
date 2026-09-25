const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const auth = require('../middleware/auth');
const Admin = require('../models/Admin');
const User = require('../models/User');

// Simple admin check - in production use separate admin auth
const adminAuth = async (req, res, next) => {
    // For now, allow if user is authenticated and we add isAdmin check later
    auth(req, res, next);
};

// Initialize admin settings if not exists
async function ensureAdmin() {
    const existing = await Admin.findOne();
    if (!existing) {
        const hashedPw = await bcrypt.hash('admin', 10);
        await Admin.create({ username: 'admin', password: hashedPw });
    }
    return Admin.findOne();
}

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
        res.json({ message: 'Settings updated', admin });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/admin/users — get all users (protected admin)
router.get('/users', adminAuth, async (req, res) => {
    try {
        const users = await User.find().select('-password').sort({ createdAt: -1 });
        res.json({ users, total: users.length });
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

        user.usage.no_of_projects += (add_projects || 0);
        await user.save();
        res.json({ message: 'Updated', no_of_projects: user.usage.no_of_projects });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT /api/admin/payment-requests/:userId/:index/approve
router.put('/payment-requests/:userId/:index/approve', adminAuth, async (req, res) => {
    try {
        const { projects } = req.body;
        const user = await User.findById(req.params.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const idx = Number(req.params.index);
        const entry = user.payment_history[idx];
        if (!entry) return res.status(404).json({ message: 'Payment entry not found' });

        entry.request_handled = true;
        entry.date_of_access = new Date();
        user.usage.no_of_projects += (Number(projects) || 0);
        await user.save();

        // Real-time notify all admin clients
        const io = req.app.get('io');
        if (io) {
            io.emit('paymentApproved', {
                userId: user._id,
                email: user.email,
                projects_granted: Number(projects) || 0,
                timestamp: new Date()
            });
        }

        res.json({ message: 'Approved', no_of_projects: user.usage.no_of_projects });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT /api/admin/payment-requests/:userId/:index/reject
router.put('/payment-requests/:userId/:index/reject', adminAuth, async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const idx = Number(req.params.index);
        const entry = user.payment_history[idx];
        if (!entry) return res.status(404).json({ message: 'Payment entry not found' });

        entry.request_handled = true;
        await user.save();

        // Real-time notify all admin clients
        const io = req.app.get('io');
        if (io) {
            io.emit('paymentRejected', {
                userId: user._id,
                email: user.email,
                timestamp: new Date()
            });
        }

        res.json({ message: 'Rejected' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;

