const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const auth = require('../middleware/auth');
const User = require('../models/User');

// GET /api/user/profile
router.get('/profile', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId).select('-password');
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json({ user });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT /api/user/profile
router.put('/profile', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const { first_name, last_name, dob, role, institution, address, country } = req.body;

        if (first_name !== undefined) user.basic.first_name = first_name;
        if (last_name !== undefined) user.basic.last_name = last_name;
        if (dob !== undefined) user.basic.dob = new Date(dob);
        if (role !== undefined) user.basic.role = role;
        if (institution !== undefined) user.basic.institution = institution;
        if (address !== undefined) user.basic.address = address;
        if (country !== undefined) user.basic.country = country;

        await user.save();
        const updated = await User.findById(req.userId).select('-password');
        res.json({ user: updated });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT /api/user/change-password
router.put('/change-password', auth, async (req, res) => {
    try {
        const { current_password, new_password } = req.body;
        if (!current_password || !new_password) {
            return res.status(400).json({ message: 'Current and new password required' });
        }

        const user = await User.findById(req.userId);
        const valid = await bcrypt.compare(current_password, user.password);
        if (!valid) return res.status(401).json({ message: 'Current password is incorrect' });

        user.password = await bcrypt.hash(new_password, 10);
        await user.save();
        res.json({ message: 'Password updated successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/user/payment-history
router.get('/payment-history', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId).select('payment_history');
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json({ payment_history: user.payment_history });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/user/payment — add payment (for plan purchase)
router.post('/payment', auth, async (req, res) => {
    try {
        const { plan, price, projects, tx_id } = req.body;
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        if (!tx_id || !tx_id.trim()) {
            return res.status(400).json({ message: 'Transaction ID is required' });
        }

        const now = new Date();
        const entry = {
            request_handled: false,
            status: 'pending',
            plan: plan || 'Donation',
            price: Number(price) || 200,
            projects: Number(projects) || 1,
            tx_id: tx_id.trim(),
            date_of_requested: now,
            date_of_access: null
        };

        user.payment_history.unshift(entry);
        await user.save();

        const savedEntry = user.payment_history[0];

        // Notify admin panel in real-time
        const io = req.app.get('io');
        if (io) {
            const userName = [user.basic?.first_name, user.basic?.last_name].filter(Boolean).join(' ') || user.email;
            io.emit('paymentRequested', {
                payment: savedEntry,
                user: {
                    _id: user._id,
                    email: user.email,
                    name: userName
                },
                timestamp: new Date()
            });
        }

        res.json({ message: 'Payment request submitted. Awaiting admin approval.', entry: savedEntry });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
