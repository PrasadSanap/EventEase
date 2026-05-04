require('dotenv').config();
const mongoose = require('mongoose');
const User     = require('./models/User');
const Event    = require('./models/Event');
const RSVP     = require('./models/RSVP');

const connectDB = require('./config/db');

const seedData = async () => {
  try {
    await connectDB();

    // ── Wipe existing data ────────────────────────
    await Promise.all([User.deleteMany(), Event.deleteMany(), RSVP.deleteMany()]);
    console.log('🗑  Cleared existing data');

    // ── Create users ──────────────────────────────
    const admin = await User.create({
      name: 'Admin User', email: 'admin@eventease.com',
      password: 'Admin@123', role: 'admin',
    });

    const organizer = await User.create({
      name: 'Event Organizer', email: 'organizer@eventease.com',
      password: 'Org@12345', role: 'organizer',
    });

    const student1 = await User.create({
      name: 'Rahul Sharma', email: 'rahul@student.com',
      password: 'Student@1', role: 'student',
    });

    const student2 = await User.create({
      name: 'Priya Patel', email: 'priya@student.com',
      password: 'Student@2', role: 'student',
    });

    console.log('👤 Users created');

    // ── Create events ─────────────────────────────
    const events = await Event.insertMany([
      {
        name: 'HackSphere 2025',
        category: 'tech',
        description: '36-hour hackathon — build something that matters. Teams of 2–4 compete for ₹50,000 in prizes.',
        emoji: '💻',
        date: new Date('2025-09-12'),
        time: '10:00 AM',
        venue: 'Innovation Lab, Block C',
        maxSeats: 200,
        isOpen: true,
        organizer: organizer._id,
      },
      {
        name: 'AI Summit Campus Edition',
        category: 'tech',
        description: 'Expert talks on LLMs, Computer Vision, and AI Ethics. Live demos and Q&A sessions.',
        emoji: '🤖',
        date: new Date('2025-09-20'),
        time: '9:00 AM',
        venue: 'Auditorium A',
        maxSeats: 500,
        isOpen: true,
        organizer: organizer._id,
      },
      {
        name: 'Inter-College Cricket League',
        category: 'sports',
        description: 'Season opener of the inter-college cricket championship. 8 teams battle it out.',
        emoji: '🏏',
        date: new Date('2025-09-15'),
        time: '8:00 AM',
        venue: 'Main Sports Ground',
        maxSeats: 150,
        isOpen: true,
        organizer: organizer._id,
      },
      {
        name: 'Cultural Fest – Utkarsh 2025',
        category: 'cultural',
        description: 'Annual cultural extravaganza with dance, music, drama competitions and celebrity performances.',
        emoji: '🎭',
        date: new Date('2025-10-05'),
        time: '4:00 PM',
        venue: 'Open-Air Theatre',
        maxSeats: 1000,
        isOpen: true,
        organizer: organizer._id,
      },
      {
        name: 'Web Dev Bootcamp',
        category: 'workshop',
        description: 'Hands-on 2-day workshop covering React, Node.js, and MongoDB. Bring your laptop!',
        emoji: '🛠',
        date: new Date('2025-09-28'),
        time: '10:00 AM',
        venue: 'Computer Lab 3',
        maxSeats: 60,
        isOpen: true,
        organizer: organizer._id,
      },
      {
        name: 'Basketball 3×3 Tournament',
        category: 'sports',
        description: 'Fast-paced 3-on-3 basketball. Register your team and compete for the championship.',
        emoji: '🏀',
        date: new Date('2025-10-10'),
        time: '3:00 PM',
        venue: 'Indoor Sports Complex',
        maxSeats: 80,
        isOpen: true,
        organizer: organizer._id,
      },
    ]);

    console.log('📅 Events created');

    // ── Seed a couple of RSVPs ─────────────────────
    const rsvp1 = await RSVP.create({ user: student1._id, event: events[0]._id });
    const rsvp2 = await RSVP.create({ user: student1._id, event: events[3]._id });
    const rsvp3 = await RSVP.create({ user: student2._id, event: events[0]._id });

    // Update event rsvpList
    await Event.findByIdAndUpdate(events[0]._id, { $push: { rsvpList: { $each: [student1._id, student2._id] } } });
    await Event.findByIdAndUpdate(events[3]._id, { $push: { rsvpList: student1._id } });

    // Update user rsvpEvents
    await User.findByIdAndUpdate(student1._id, { $set: { rsvpEvents: [events[0]._id, events[3]._id] } });
    await User.findByIdAndUpdate(student2._id, { $set: { rsvpEvents: [events[0]._id] } });

    console.log('🎟  RSVPs seeded');

    console.log('\n✅ Database seeded successfully!\n');
    console.log('─────────────────────────────────────────');
    console.log('Demo Accounts:');
    console.log('  Admin     → admin@eventease.com     / Admin@123');
    console.log('  Organizer → organizer@eventease.com / Org@12345');
    console.log('  Student 1 → rahul@student.com       / Student@1');
    console.log('  Student 2 → priya@student.com       / Student@2');
    console.log('─────────────────────────────────────────\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err);
    process.exit(1);
  }
};

seedData();
