const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

// Reads the token from the Authorization header, then falls back to the
// HttpOnly cookie set by login and register.
const getToken = (req) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme === 'Bearer' && token) {
    return token;
  }

  return req.cookies?.token || null;
};

// Verifies the token and attaches the current user to req.user.
const requireAuth = async (req, res, next) => {
  try {
    const token = getToken(req);

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select('_id email username name createdAt');

    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

module.exports = { requireAuth };
