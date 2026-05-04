const express = require('express');
const router  = express.Router();

const { createEvent, getEvents, getEventById, updateEvent, deleteEvent, rsvpEvent } = require('../controllers/eventController');
const { protect, restrictTo } = require('../middleware/auth');

// ── Event routes ────────────────────────────────

// Create event (only organizer/admin)
router.post('/', protect, restrictTo('organizer', 'admin'), createEvent);

// Get all events
router.get('/', getEvents);

// Get single event by ID
router.get('/:id', getEventById);

// Update event (only organizer/admin)
router.put('/:id', protect, restrictTo('organizer', 'admin'), updateEvent);

// Delete event (only organizer/admin)
router.delete('/:id', protect, restrictTo('organizer', 'admin'), deleteEvent);

// RSVP to event (any logged-in user)
router.post('/:id/rsvp', protect, rsvpEvent);

module.exports = router;
