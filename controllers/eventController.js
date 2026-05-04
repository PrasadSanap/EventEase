const Event = require('../models/Event');
const RSVP  = require('../models/RSVP');
const User  = require('../models/User');
const Activity = require('../models/Activity'); // ✅ ADD THIS

// ── GET /api/events ──────────────────────────────
exports.getEvents = async (req, res, next) => {
  try {
    const { category, search, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (category && category !== 'all') filter.category = category.toLowerCase();
    if (search) filter.$text = { $search: search };

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [events, total] = await Promise.all([
      Event.find(filter)
        .populate('organizer', 'name email')
        .sort({ date: 1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Event.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      events,
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/events/:id ──────────────────────────
exports.getEventById = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('organizer', 'name email')
      .populate('rsvpList', 'name email');

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    res.status(200).json({ success: true, event });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/events ─────────────────────────────
exports.createEvent = async (req, res, next) => {
  try {
    const { name, category, description, emoji, date, time, venue, maxSeats } = req.body;

    const emojiMap = { tech: '💻', sports: '⚽', cultural: '🎭', workshop: '🛠' };

    const event = await Event.create({
      name,
      category,
      description,
      emoji: emoji || emojiMap[category?.toLowerCase()] || '🎉',
      date,
      time,
      venue,
      maxSeats,
      organizer: req.user._id,
    });

    // ✅ Track activity
    await Activity.create({
      userId: req.user._id,
      action: "Created Event",
      details: event.name
    });

    res.status(201).json({ success: true, event });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/events/:id ────────────────────────
exports.updateEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });

    if (event.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorised.' });
    }

    const allowed = ['name', 'category', 'description', 'emoji', 'date', 'time', 'venue', 'maxSeats', 'isOpen'];
    allowed.forEach(field => {
      if (req.body[field] !== undefined) event[field] = req.body[field];
    });

    await event.save();

    // ✅ Track activity
    await Activity.create({
      userId: req.user._id,
      action: "Updated Event",
      details: event.name
    });

    res.status(200).json({ success: true, event });
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/events/:id ───────────────────────
exports.deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });

    if (event.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorised.' });
    }

    await Event.findByIdAndDelete(req.params.id);
    await RSVP.deleteMany({ event: req.params.id });

    // ✅ Track activity
    await Activity.create({
      userId: req.user._id,
      action: "Deleted Event",
      details: event.name
    });

    res.status(200).json({ success: true, message: 'Event deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/events/:id/rsvp ────────────────────
exports.rsvpEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });

    if (!event.isOpen) {
      return res.status(400).json({ success: false, message: 'Registrations are closed.' });
    }

    if (event.rsvpList.length >= event.maxSeats) {
      return res.status(400).json({ success: false, message: 'No seats available.' });
    }

    const existing = await RSVP.findOne({ user: req.user._id, event: event._id });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Already registered.' });
    }

    await RSVP.create({ user: req.user._id, event: event._id });

    event.rsvpList.push(req.user._id);
    await event.save();

    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { rsvpEvents: event._id }
    });

    // ✅ Track activity
    await Activity.create({
      userId: req.user._id,
      action: "RSVP Event",
      details: event.name
    });

    res.status(200).json({
      success: true,
      message: `Registered for "${event.name}"`,
    });
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/events/:id/rsvp ──────────────────
exports.cancelRsvp = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });

    const rsvp = await RSVP.findOneAndDelete({ user: req.user._id, event: event._id });
    if (!rsvp) return res.status(404).json({ success: false, message: 'RSVP not found.' });

    event.rsvpList = event.rsvpList.filter(uid => uid.toString() !== req.user._id.toString());
    await event.save();

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { rsvpEvents: event._id }
    });

    // ✅ Track activity
    await Activity.create({
      userId: req.user._id,
      action: "Cancelled RSVP",
      details: event.name
    });

    res.status(200).json({ success: true, message: 'RSVP cancelled.' });
  } catch (err) {
    next(err);
  }
};