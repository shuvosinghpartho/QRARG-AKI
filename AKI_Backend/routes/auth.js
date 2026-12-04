const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Admin = require('../models/Admin');

// Middleware to verify JWT
const auth = require('../middleware/auth');

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
    try {
        const { email, password, first_name, last_name, role, institution, address, country, dob } = req.body;
        if (!email || !password || !first_name || !last_name) {
            return res.status(400).json({ message: 'Email, password, first name, and last name are required' });
        }

        const existing = await User.findOne({ email: email.toLowerCase() });
        if (existing) return res.status(409).json({ message: 'Email already registered' });

        // Get free project count from admin settings
        let freeProjects = 3;
        const admin = await Admin.findOne();
        if (admin) freeProjects = admin.free_project;

        const hashedPassword = await bcrypt.hash(password, 10);
        const now = new Date();

        const user = new User({
            email: email.toLowerCase(),
            password: hashedPassword,
            basic: {
                first_name, last_name,
                dob: dob ? new Date(dob) : null,
                role: role || '',
                institution: institution || '',
                address: address || '',
                country: country || '',
                reg_date: now
            },
            usage: { no_of_projects: freeProjects },
            payment_history: [{
                request_handled: true,
                plan: 'Free',
                price: 0,
                tx_id: 'N/A',
                date_of_requested: now,
                date_of_access: now
            }]
        });

        await user.save();

        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({
            token,
            user: {
                id: user._id,
                email: user.email,
                first_name: user.basic.first_name,
                last_name: user.basic.last_name,
                no_of_projects: user.usage.no_of_projects
            }
        });
    } catch (err) {
        console.error('Signup error:', err);
        res.status(500).json({ message: err.message });
    }
});

// POST /api/auth/signin
router.post('/signin', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

        const cleanEmail = email.toLowerCase().trim();

        // 1. Check for Admin Login (by username "admin" or email "admin@aki.com" / "admin@example.com")
        if (cleanEmail === 'admin' || cleanEmail === 'admin@aki.com' || cleanEmail === 'admin@example.com') {
            const admin = await Admin.findOne({ username: 'admin' }) || await Admin.findOne();
            if (admin) {
                const valid = await bcrypt.compare(password, admin.password);
                if (valid) {
                    const token = jwt.sign(
                        { userId: admin._id, role: 'admin', isAdmin: true },
                        process.env.JWT_SECRET,
                        { expiresIn: '7d' }
                    );
                    return res.json({
                        token,
                        user: {
                            id: admin._id,
                            email: 'admin@aki.com',
                            username: admin.username,
                            role: 'admin',
                            isAdmin: true,
                            first_name: 'Super',
                            last_name: 'Admin',
                            no_of_projects: 9999
                        }
                    });
                }
            }
        }

        // 2. Regular User Signin
        const user = await User.findOne({ email: cleanEmail });
        if (!user) {
            // Also check admin fallback if someone enters their admin password
            const admin = await Admin.findOne();
            if (admin && (cleanEmail === admin.username || cleanEmail === 'admin')) {
                const valid = await bcrypt.compare(password, admin.password);
                if (valid) {
                    const token = jwt.sign(
                        { userId: admin._id, role: 'admin', isAdmin: true },
                        process.env.JWT_SECRET,
                        { expiresIn: '7d' }
                    );
                    return res.json({
                        token,
                        user: {
                            id: admin._id,
                            email: 'admin@aki.com',
                            username: admin.username,
                            role: 'admin',
                            isAdmin: true,
                            first_name: 'Super',
                            last_name: 'Admin',
                            no_of_projects: 9999
                        }
                    });
                }
            }
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        // Check if user is suspended/banned
        if (user.is_banned) {
            return res.status(403).json({ message: 'Your account has been suspended by the administrator.' });
        }

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return res.status(401).json({ message: 'Invalid email or password' });

        const token = jwt.sign(
            { userId: user._id, role: 'user', isAdmin: false },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );
        res.json({
            token,
            user: {
                id: user._id,
                email: user.email,
                first_name: user.basic?.first_name,
                last_name: user.basic?.last_name,
                no_of_projects: user.usage?.no_of_projects
            }
        });
    } catch (err) {
        console.error('Signin error:', err);
        res.status(500).json({ message: err.message });
    }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId).select('-password');
        if (user) {
            return res.json(user);
        }

        // If not a regular user, check if Admin
        const admin = await Admin.findById(req.userId).select('-password');
        if (admin) {
            return res.json({
                _id: admin._id,
                email: 'admin@aki.com',
                username: admin.username,
                role: 'admin',
                isAdmin: true,
                basic: { first_name: 'Super', last_name: 'Admin', role: 'Administrator' }
            });
        }

        return res.status(404).json({ message: 'User not found' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
