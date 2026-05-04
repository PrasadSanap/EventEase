const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
      maxlength: [100, 'Event name cannot exceed 100 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['tech', 'sports', 'cultural', 'workshop'],
      lowercase: true,
    },
    description: {
      type: String,
      default: '',
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    emoji: {
      type: String,
      default: '🎉',
    },
    date: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    time: {
      type: String,
      required: [true, 'Event time is required'],
    },
    venue: {
      type: String,
      required: [true, 'Venue is required'],
      trim: true,
    },
    maxSeats: {
      type: Number,
      required: [true, 'Max seats is required'],
      min: [1, 'Must allow at least 1 seat'],
    },
    isOpen: {
      type: Boolean,
      default: true,
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rsvpList: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Virtual: current seat count ──────────────────
eventSchema.virtual('seatsTaken').get(function () {
  return this.rsvpList.length;
});

// ── Virtual: seats remaining ─────────────────────
eventSchema.virtual('seatsAvailable').get(function () {
  return this.maxSeats - this.rsvpList.length;
});

// ── Index for fast search ────────────────────────
eventSchema.index({ name: 'text', description: 'text' });
eventSchema.index({ category: 1, date: 1 });

module.exports = mongoose.model('Event', eventSchema);
