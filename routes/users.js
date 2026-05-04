const express = require('express');
const router  = express.Router();
const {
  getAllUsers, getParticipants, getMyEvents,
  getUser, updateProfile, deleteUser,
} = require('../controllers/userController');
const { protect, restrictTo } = require('../middleware/auth');

// GET  /api/users/my-events        – logged-in user's RSVPs
router.get('/my-events', protect, getMyEvents);

// GET  /api/users/participants     – organizer / admin: all RSVP records
router.get('/participants', protect, restrictTo('organizer', 'admin'), getParticipants);

// PATCH /api/users/profile         – update own profile
router.patch('/profile', protect, updateProfile);

// ── Admin-only routes ────────────────────────────
// GET  /api/users                  – all users
router.get('/', protect, restrictTo('admin'), getAllUsers);

// GET  /api/users/:id
router.get('/:id', protect, restrictTo('admin'), getUser);

// DELETE /api/users/:id
router.delete('/:id', protect, restrictTo('admin'), deleteUser);

module.exports = router;
