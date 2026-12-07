const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { generateToken, protect } = require('../middleware/auth');

// Emails are stored lowercase. String() also stops query objects like { "$gt": "" } being passed in.
const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

// Register. Public sign-up always creates a student account; the owner account comes from seed.js.
router.post('/register', async (req, res) => {
  try {
    const { name, password, phone, collegeId } = req.body;
    const email = normalizeEmail(req.body.email);
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already registered' });

    const user = await User.create({ name, email, password, phone, collegeId, role: 'customer' });
    res.status(201).json({
      _id: user._id, name: user.name, email: user.email,
      role: user.role, phone: user.phone, collegeId: user.collegeId,
      token: generateToken(user._id)
    });
  } catch (error) {
    const status = error.name === 'ValidationError' ? 400 : 500;
    res.status(status).json({ message: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { password } = req.body;
    const user = await User.findOne({ email: normalizeEmail(req.body.email) });
    if (!user || !(await user.comparePassword(String(password || '')))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    res.json({
      _id: user._id, name: user.name, email: user.email,
      role: user.role, phone: user.phone, collegeId: user.collegeId, avatar: user.avatar,
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get current user
router.get('/me', protect, async (req, res) => {
  res.json(req.user);
});

module.exports = router;
