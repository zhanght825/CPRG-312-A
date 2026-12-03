const express = require('express');
const User = require('../models/User');
const { ensureAuthenticated, ensureAdmin } = require('../middlewares/auth');
const { validateProfile } = require('../utils/profileValidation');
const { encryptedFields, publicUser } = require('../utils/profileCrypto');
const router = express.Router();
router.get('/profile', ensureAuthenticated, (req, res) => {
    res.json({ message: 'User profile', user: publicUser(req.user) });
});
router.put('/profile', ensureAuthenticated, async (req, res, next) => {
    try {
        const result = validateProfile(req.body);
        if (result.error) return res.status(400).json({ message: result.error });
        const { name, email, bio } = result.data;
        // Never accept an owner, MongoDB filter, or role from the request body.
        const user = await User.findByIdAndUpdate(req.user._id,
            { $set: { name, ...encryptedFields(email, bio) } },
            { new: true, runValidators: true });
        if (!user) return res.status(401).json({ message: 'Invalid user' });
        res.json({ message: 'Profile updated', user: publicUser(user) });
    } catch (err) { next(err); }
});
router.get('/dashboard', ensureAuthenticated, (req, res) => {
    res.json({ message: `Welcome ${req.user.name || req.user.username}`, role: req.user.role,
        features: req.user.role === 'admin' ? ['profile','projects','admin'] : ['profile','projects'] });
});
router.get('/admin', ensureAuthenticated, ensureAdmin, (req, res) => res.json({ message: 'Welcome to the Admin Dashboard' }));
module.exports = router;
