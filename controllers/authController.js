const jwt  = require('jsonwebtoken');
const User = require('../models/User');
const Activity = require('../models/Activity');

// ── Helper: sign JWT ─────────────────────────────
const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const sendToken = (user, statusCode, res) => {
  const token = signToken(user._id);
  user.password = undefined;

  res.status(statusCode).json({
    success: true,
    token,
    user: {
      _id:   user._id,
      name:  user.name,
      email: user.email,
      role:  user.role,
    },
  });
};

// ── POST /api/auth/register ──────────────────────
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const safeRole = ['student', 'organizer'].includes(role) ? role : 'student';

    const user = await User.create({ name, email, password, role: safeRole });

    // ✅ Track activity
    await Activity.create({
      userId: user._id,
      action: "User Registered",
      details: `New user registered with email ${email}`
    });

    sendToken(user, 201, res);
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/login ─────────────────────────
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password.'
      });
    }

    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    // ✅ Track activity
    await Activity.create({
      userId: user._id,
      action: "User Logged In",
      details: `User logged in with email ${email}`
    });

    sendToken(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// ── GET /api/auth/me ─────────────────────────────
exports.getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user
  });
};