const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (!token) return res.status(401).json({ message: 'No token provided' });

        jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
            if (err) return res.status(401).json({ message: 'Invalid or expired token' });
            req.userId = decoded.userId;
            req.userRole = decoded.role || 'user';
            req.isAdmin = !!decoded.isAdmin;

            // Check if user is banned
            if (!req.isAdmin && req.userId) {
                try {
                    const user = await User.findById(req.userId).select('is_banned');
                    if (user && user.is_banned) {
                        return res.status(403).json({ message: 'Your account has been suspended by the administrator.' });
                    }
                } catch (e) {
                    // ignore db lookup failure here
                }
            }

            next();
        });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
};

