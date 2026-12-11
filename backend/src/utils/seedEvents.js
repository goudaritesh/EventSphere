require('dotenv').config();
const { connectDatabase, disconnectDatabase } = require('../config/database');
const Event = require('../models/Event');
const { resolveEventImageUrl } = require('./eventImages');

const CATEGORIES = [
  'Concert',
  'Conference',
  'Sports',
  'Theatre',
  'Technology',
  'Other',
];

const VENUES = [
  'Bhubaneswar Convention Centre',
  'Mumbai NSCI Dome',
  'Bengaluru Palace Grounds',
  'Delhi Indira Gandhi Arena',
  'Hyderabad HITEX Exhibition Center',
  'Chennai Music Academy',
  'Pune Balewadi Stadium',
  'Kolkata Science City Auditorium',
  'Jaipur Birla Auditorium',
  'Kochi Bolgatty Waterfront',
];

const TITLE_PREFIXES = {
  Concert: [
    'Indie Night',
    'Symphony Live',
    'Acoustic Sessions',
    'Electronic Pulse',
  ],
  Conference: [
    'Cloud Summit',
    'Product Leaders Forum',
    'AI Builders Con',
    'Design Systems Conf',
  ],
  Sports: [
    'Champions Cup',
    'Pro Badminton Open',
    'City Marathon Expo',
    'Premier Futsal Clash',
  ],
  Theatre: [
    'Moonlight Stage',
    'Classic Drama Fest',
    'Improv Comedy Gala',
    'Folk Heritage Show',
  ],
  Technology: [
    'JS Developer Summit',
    'Full-Stack Meetup',
    'DevSecOps Bootcamp',
    'Open Source Day',
  ],
  Other: [
    'Food & Culture Fest',
    'Startup Demo Day',
    'Photography Walk',
    'Creators Carnival',
  ],
};

const PRICES = [299, 499, 750, 999, 1299, 1500, 1999, 2499, 3499, 4999];
const SEAT_COUNTS = [0, 5, 8, 25, 40, 60, 80, 100, 150, 220, 300, 500];

const buildSeedEvents = (count = 120, nowMs = Date.now()) => {
  const events = [];

  for (let i = 0; i < count; i += 1) {
    const category = CATEGORIES[i % CATEGORIES.length];
    const venue = VENUES[i % VENUES.length];
    const prefixes = TITLE_PREFIXES[category];
    const titleBase =
      prefixes[Math.floor(i / CATEGORIES.length) % prefixes.length];
    const edition = Math.floor(i / (CATEGORIES.length * prefixes.length)) + 1;
    const daysAhead = 3 + ((i * 3) % 300);
    const hourOffset = (i % 8) + 10;

    const dateTime = new Date(nowMs + daysAhead * 24 * 60 * 60 * 1000);
    dateTime.setUTCHours(hourOffset, 0, 0, 0);

    events.push({
      eventCode: `EVT${String(1001 + i)}`,
      name: `${titleBase} ${edition > 1 ? `Vol. ${edition}` : '2027'}`,
      venue,
      category,
      dateTime,
      ticketPrice: PRICES[i % PRICES.length],
      availableSeats: SEAT_COUNTS[i % SEAT_COUNTS.length],
      imageUrl: resolveEventImageUrl({
        name: `${titleBase} ${edition > 1 ? `Vol. ${edition}` : '2027'}`,
        category,
      }),
    });
  }

  return events;
};

const seedEvents = async (count = 120) => {
  const uri =
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/eventsphere';
  await connectDatabase(uri);
  await Event.init();

  const events = buildSeedEvents(count);
  const ops = events.map((event) => ({
    updateOne: {
      filter: { eventCode: event.eventCode },
      update: {
        $setOnInsert: {
          eventCode: event.eventCode,
          name: event.name,
          venue: event.venue,
          category: event.category,
          dateTime: event.dateTime,
          ticketPrice: event.ticketPrice,
          availableSeats: event.availableSeats,
        },
        $set: { imageUrl: event.imageUrl },
      },
      upsert: true,
    },
  }));

  const result = await Event.bulkWrite(ops);
  const totalInDb = await Event.countDocuments();

  console.log(
    `Seeded ${result.upsertedCount} new events (${events.length} processed). Total events in DB: ${totalInDb}`
  );
  await disconnectDatabase();
  return totalInDb;
};

if (require.main === module) {
  seedEvents().catch(async (error) => {
    console.error('Failed to seed events:', error.message);
    await disconnectDatabase();
    process.exit(1);
  });
}

module.exports = {
  buildSeedEvents,
  seedEvents,
};
