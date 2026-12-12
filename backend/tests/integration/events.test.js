process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test_secret_for_eventsphere_only';

const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const cache = require('../../src/utils/cache');

const TEST_DB_URI =
  process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/eventsphere_test';

let adminToken;
let customerToken;
let customerId;

const futureDate = (daysAhead = 30) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

const baseEventData = () => ({
  eventCode: 'EVT001',
  name: 'JavaScript Developer Conference',
  venue: 'Bhubaneswar Convention Centre',
  category: 'Conference',
  dateTime: futureDate(30),
  ticketPrice: 500,
  availableSeats: 100,
});

beforeAll(async () => {
  await mongoose.connect(TEST_DB_URI);
  await Event.init();
});

beforeEach(async () => {
  await cache.clear();
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }

  const password = await bcrypt.hash('Password123', 10);

  const admin = await User.create({
    name: 'Test Admin',
    email: 'admin@example.com',
    password,
    role: 'admin',
  });

  const customer = await User.create({
    name: 'Test Customer',
    email: 'customer@example.com',
    password,
    role: 'customer',
  });
  customerId = customer._id;

  adminToken = jwt.sign(
    { userId: admin._id.toString(), role: admin.role },
    process.env.JWT_SECRET
  );

  customerToken = jwt.sign(
    { userId: customer._id.toString(), role: customer.role },
    process.env.JWT_SECRET
  );
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('POST /api/events', () => {
  it('allows an admin to create an event', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(baseEventData());

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.event.eventCode).toBe('EVT001');
  });

  it('rejects unauthenticated requests with 401', async () => {
    const response = await request(app)
      .post('/api/events')
      .send(baseEventData());

    expect(response.status).toBe(401);
  });

  it('rejects customers creating events with 403', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(baseEventData());

    expect(response.status).toBe(403);
  });

  it('rejects duplicate event codes (case-insensitive) with 409', async () => {
    await Event.create(baseEventData());

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...baseEventData(), eventCode: 'evt001' });

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
  });

  it('rejects events with past dates with 400', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...baseEventData(),
        dateTime: '2020-01-01T10:00:00.000Z',
      });

    expect(response.status).toBe(400);
  });

  it('rejects negative ticket prices or negative seats with 400', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...baseEventData(),
        ticketPrice: -50,
      });

    expect(response.status).toBe(400);
  });
});

describe('GET /api/events', () => {
  it('rejects unauthenticated requests with 401', async () => {
    const response = await request(app).get('/api/events');
    expect(response.status).toBe(401);
  });

  it('returns only upcoming events sorted by dateTime', async () => {
    await Event.create({
      ...baseEventData(),
      eventCode: 'PAST01',
      name: 'Past Event',
      dateTime: new Date('2020-01-01T10:00:00.000Z'),
    });
    await Event.create({
      ...baseEventData(),
      eventCode: 'FUT02',
      name: 'Later Event',
      dateTime: futureDate(60),
    });
    await Event.create({
      ...baseEventData(),
      eventCode: 'FUT01',
      name: 'Sooner Event',
      dateTime: futureDate(10),
    });

    const response = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(2);
    expect(response.body.events[0].eventCode).toBe('FUT01');
    expect(response.body.events[1].eventCode).toBe('FUT02');
  });

  it('supports server-side pagination and sorting via ?page, ?limit, and ?sort', async () => {
    await Event.create([
      {
        ...baseEventData(),
        eventCode: 'PG01',
        ticketPrice: 100,
        dateTime: futureDate(5),
      },
      {
        ...baseEventData(),
        eventCode: 'PG02',
        ticketPrice: 500,
        dateTime: futureDate(6),
      },
      {
        ...baseEventData(),
        eventCode: 'PG03',
        ticketPrice: 300,
        dateTime: futureDate(7),
      },
      {
        ...baseEventData(),
        eventCode: 'PG04',
        ticketPrice: 900,
        dateTime: futureDate(8),
      },
      {
        ...baseEventData(),
        eventCode: 'PG05',
        ticketPrice: 200,
        dateTime: futureDate(9),
      },
    ]);

    const response = await request(app)
      .get('/api/events?page=2&limit=2&sort=price_desc')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(response.status).toBe(200);
    expect(response.body.total).toBe(5);
    expect(response.body.page).toBe(2);
    expect(response.body.limit).toBe(2);
    expect(response.body.totalPages).toBe(3);
    expect(response.body.events).toHaveLength(2);
    expect(response.body.events.map((e) => e.eventCode)).toEqual([
      'PG03',
      'PG05',
    ]);
  });
});

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await Event.create([
      {
        eventCode: 'CONF01',
        name: 'JavaScript Developer Conference',
        venue: 'Bhubaneswar Convention Centre',
        category: 'Conference',
        dateTime: futureDate(15),
        ticketPrice: 500,
        availableSeats: 100,
      },
      {
        eventCode: 'CONC01',
        name: 'Indie Rock Night',
        venue: 'Mumbai Arena',
        category: 'Concert',
        dateTime: futureDate(45),
        ticketPrice: 1200,
        availableSeats: 200,
      },
    ]);
  });

  it('rejects unauthenticated search requests with 401', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({ name: 'JavaScript' });

    expect(response.status).toBe(401);
  });

  it('filters events by name', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${customerToken}`)
      .query({ name: 'JavaScript' });

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].eventCode).toBe('CONF01');
  });

  it('filters events by venue', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${customerToken}`)
      .query({ venue: 'Mumbai' });

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].eventCode).toBe('CONC01');
  });

  it('filters events by category and returns empty array when unmatched', async () => {
    const matched = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${customerToken}`)
      .query({ category: 'Conference' });
    expect(matched.status).toBe(200);
    expect(matched.body.events).toHaveLength(1);

    const unmatched = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${customerToken}`)
      .query({ category: 'Sports' });
    expect(unmatched.status).toBe(200);
    expect(unmatched.body.events).toHaveLength(0);
  });

  it('filters events by price range and date range', async () => {
    const priceRes = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${customerToken}`)
      .query({ minPrice: 400, maxPrice: 800 });

    expect(priceRes.status).toBe(200);
    expect(priceRes.body.events).toHaveLength(1);
    expect(priceRes.body.events[0].eventCode).toBe('CONF01');

    const startDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const endDate = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const dateRes = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${customerToken}`)
      .query({ startDate, endDate });

    expect(dateRes.status).toBe(200);
    expect(dateRes.body.events).toHaveLength(1);
    expect(dateRes.body.events[0].eventCode).toBe('CONC01');
  });

  it('rejects invalid price or date ranges with 400', async () => {
    const badPrice = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${customerToken}`)
      .query({ minPrice: 1000, maxPrice: 200 });
    expect(badPrice.status).toBe(400);

    const badDates = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${customerToken}`)
      .query({ startDate: '2027-05-10', endDate: '2027-05-01' });
    expect(badDates.status).toBe(400);
  });
});

describe('GET /api/events/suggestions', () => {
  beforeEach(async () => {
    await Event.create([
      {
        eventCode: 'SUG01',
        name: 'JavaScript Developer Summit',
        venue: 'Bhubaneswar Convention Centre',
        category: 'Technology',
        dateTime: futureDate(12),
        ticketPrice: 500,
        availableSeats: 50,
      },
      {
        eventCode: 'SUG02',
        name: 'Jazz Acoustic Night',
        venue: 'Mumbai NSCI Dome',
        category: 'Concert',
        dateTime: futureDate(20),
        ticketPrice: 900,
        availableSeats: 80,
      },
    ]);
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app)
      .get('/api/events/suggestions')
      .query({ q: 'Java', field: 'name' });
    expect(res.status).toBe(401);
  });

  it('returns cached name and venue auto-suggestions matching query', async () => {
    const nameRes = await request(app)
      .get('/api/events/suggestions')
      .set('Authorization', `Bearer ${customerToken}`)
      .query({ q: 'Ja', field: 'name' });

    expect(nameRes.status).toBe(200);
    expect(nameRes.headers['x-cache']).toBe('MISS');
    expect(nameRes.body.suggestions).toHaveLength(2);
    expect(nameRes.body.suggestions.map((s) => s.label)).toEqual(
      expect.arrayContaining([
        'JavaScript Developer Summit',
        'Jazz Acoustic Night',
      ])
    );

    const cachedRes = await request(app)
      .get('/api/events/suggestions')
      .set('Authorization', `Bearer ${customerToken}`)
      .query({ q: 'Ja', field: 'name' });
    expect(cachedRes.headers['x-cache']).toBe('HIT');

    const venueRes = await request(app)
      .get('/api/events/suggestions')
      .set('Authorization', `Bearer ${customerToken}`)
      .query({ q: 'Mumbai', field: 'venue' });

    expect(venueRes.status).toBe(200);
    expect(venueRes.body.suggestions).toHaveLength(1);
    expect(venueRes.body.suggestions[0].label).toBe('Mumbai NSCI Dome');
  });
});

describe('GET /api/events/:id', () => {
  it('rejects unauthenticated requests with 401', async () => {
    const event = await Event.create(baseEventData());
    const response = await request(app).get(`/api/events/${event._id}`);
    expect(response.status).toBe(401);
  });

  it('returns event details by ID and rejects invalid IDs', async () => {
    const event = await Event.create(baseEventData());

    const ok = await request(app)
      .get(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(ok.status).toBe(200);
    expect(ok.body.event.eventCode).toBe('EVT001');

    const bad = await request(app)
      .get('/api/events/not-an-id')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(bad.status).toBe(400);
  });
});

describe('PUT /api/events/:id', () => {
  it('allows an admin to update an event', async () => {
    const event = await Event.create(baseEventData());

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 750 });

    expect(response.status).toBe(200);
    expect(response.body.event.ticketPrice).toBe(750);
  });

  it('rejects duplicate event code on update with 409', async () => {
    const first = await Event.create(baseEventData());
    const second = await Event.create({
      ...baseEventData(),
      eventCode: 'EVT002',
    });

    const response = await request(app)
      .put(`/api/events/${second._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: first.eventCode });

    expect(response.status).toBe(409);
  });

  it('returns 400 on invalid event ID and 404 when missing', async () => {
    const badId = await request(app)
      .put('/api/events/invalid-id')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 600 });
    expect(badId.status).toBe(400);

    const missingId = new mongoose.Types.ObjectId();
    const notFound = await request(app)
      .put(`/api/events/${missingId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 600 });
    expect(notFound.status).toBe(404);
  });
});

describe('DELETE /api/events/:id', () => {
  it('allows an admin to delete an event and rejects customers with 403', async () => {
    const event = await Event.create(baseEventData());

    const forbidden = await request(app)
      .delete(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(forbidden.status).toBe(403);

    const ok = await request(app)
      .delete(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ok.status).toBe(200);
    expect(await Event.findById(event._id)).toBeNull();
  });

  it('prevents deleting an event that has booking history with 409', async () => {
    const event = await Event.create(baseEventData());
    await Booking.create({
      user: customerId,
      event: event._id,
      tickets: 1,
      ticketPriceAtBooking: 500,
      totalPrice: 500,
      status: 'confirmed',
    });

    const response = await request(app)
      .delete(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(409);
    expect(await Event.findById(event._id)).not.toBeNull();
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('increases available seats for admin and rejects zero or negative seats', async () => {
    const event = await Event.create(baseEventData());

    const zeroRes = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 0 });
    expect(zeroRes.status).toBe(400);

    const negRes = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: -10 });
    expect(negRes.status).toBe(400);

    const ok = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(ok.status).toBe(200);
    expect(ok.body.event.availableSeats).toBe(150);
  });
});
