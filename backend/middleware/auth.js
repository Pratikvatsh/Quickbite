const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Without JWT_SECRET the server signs tokens with a random key, so nobody can forge them,
// but everyone is signed out whenever the server restarts.
const JWT_SECRET = process.env.JWT_SECRET || (() => {
  console.warn('JWT_SECRET is not set: using a random key for this run. Sessions end when the server restarts.');
  return crypto.randomBytes(32).toString('hex');
})();

const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) return res.status(401).json({ message: 'Not authorized, no token' });

    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) return res.status(401).json({ message: 'User not found' });
    next();
  } catch (error) {
    res.status(401).json({ message: 'Not authorized, token failed' });
  }
};

const ownerOnly = (req, res, next) => {
  if (req.user && req.user.role === 'owner') return next();
  res.status(403).json({ message: 'Access denied: Owner only' });
};

const generateToken = (id) => {
  return jwt.sign({ id }, JWT_SECRET, { expiresIn: '7d' });
};

module.exports = { protect, ownerOnly, generateToken };
