const User  = require('../models/User');
const RSVP  = require('../models/RSVP');

// ── GET /api/users  (admin only) ─────────────────
exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.status(200).json({ success: true, total: users.length, users });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/users/participants  (organizer/admin) ──
// Returns all users who have at least one RSVP, with event details
exports.getParticipants = async (req, res, next) => {
  try {
    const rsvps = await RSVP.find({ status: 'confirmed' })
      .populate('user',  'name email createdAt')
      .populate('event', 'name category date')
      .sort({ createdAt: -1 });

    const participants = rsvps.map(r => ({
      _id:       r._id,
      userName:  r.user?.name,
      userEmail: r.user?.email,
      eventName: r.event?.name,
      category:  r.event?.category,
      eventDate: r.event?.date,
      rsvpDate:  r.createdAt,
      status:    r.status,
    }));

    res.status(200).json({ success: true, total: participants.length, participants });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/users/my-events ─────────────────────
exports.getMyEvents = async (req, res, next) => {
  try {
    const rsvps = await RSVP.find({ user: req.user._id })
      .populate('event', 'name category description date time venue maxSeats rsvpList emoji isOpen')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, total: rsvps.length, rsvps });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/users/:id  (admin) ──────────────────
exports.getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password').populate('rsvpEvents');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.status(200).json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/users/profile ─────────────────────
exports.updateProfile = async (req, res, next) => {
  try {
    const allowed = ['name', 'avatar'];
    const updates = {};
    allowed.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true, runValidators: true,
    }).select('-password');

    res.status(200).json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/users/:id  (admin) ───────────────
exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    await RSVP.deleteMany({ user: req.params.id });
    res.status(200).json({ success: true, message: 'User deleted.' });
  } catch (err) {
    next(err);
  }
};
