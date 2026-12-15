const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;
const USERNAME_MESSAGE =
  'Username must be 3 to 30 characters using only letters, numbers, dots, underscores or hyphens';
const COOKIE_NAME = 'token';
const DEFAULT_EXPIRY = '7d';

const signToken = (user) =>
  jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || DEFAULT_EXPIRY,
  });

const publicUser = (user) => ({
  _id: user._id,
  username: user.username,
  createdAt: user.createdAt,
});

const maxAgeFromExpiry = (value) => {
  const match = /^(\d+)([smhd])$/.exec(String(value || DEFAULT_EXPIRY).trim());

  if (!match) {
    return 7 * 24 * 60 * 60 * 1000;
  }

  const units = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return Number(match[1]) * units[match[2]];
};

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

// Returns the token in the body for API clients and sets the same token as an
// HttpOnly cookie for the browser.
const sendSession = (res, status, user) => {
  const token = signToken(user);

  res.cookie(COOKIE_NAME, token, {
    ...cookieOptions(),
    maxAge: maxAgeFromExpiry(process.env.JWT_EXPIRES_IN),
  });

  return res.status(status).json({ token, user: publicUser(user) });
};

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const username = String(req.body.username || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const confirmPassword = String(req.body.confirmPassword || '');

    if (!username) {
      return res.status(400).json({ error: 'Username is required', field: 'username' });
    }

    if (!USERNAME_PATTERN.test(username)) {
      return res.status(400).json({ error: USERNAME_MESSAGE, field: 'username' });
    }

    if (password.length < 8) {
      return res.status(400).json({
        error: 'Password must be at least 8 characters',
        field: 'password',
      });
    }

    if (!confirmPassword) {
      return res.status(400).json({
        error: 'Please confirm your password',
        field: 'confirmPassword',
      });
    }

    if (confirmPassword !== password) {
      return res.status(400).json({
        error: 'Passwords do not match',
        field: 'confirmPassword',
      });
    }

    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(409).json({
        error: 'This username is already taken',
        field: 'username',
      });
    }

    const user = await User.create({ username, password });

    return sendSession(res, 201, user);
  } catch (error) {
    // Unique index race condition.
    if (error.code === 11000) {
      return res.status(409).json({
        error: 'This username is already taken',
        field: 'username',
      });
    }
    next(error);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const username = String(req.body.username || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const user = await User.findOne({ username }).select('+password');

    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const matches = await user.comparePassword(password);

    if (!matches) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    return sendSession(res, 200, user);
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/logout
const logout = (req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions());
  res.status(200).json({ message: 'Logged out' });
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.status(200).json({ user: req.user });
};

module.exports = { register, login, logout, getMe };
