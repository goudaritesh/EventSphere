const express = require('express');
const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const generateToken = require('../../src/utils/generateToken');
const cache = require('../../src/utils/cache');
const {
  createRateLimiter,
} = require('../../src/middleware/rateLimitMiddleware');

process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test_secret_for_eventsphere_only';

let customerToken;

beforeAll(async () => {
  const uri =
    process.env.MONGODB_TEST_URI ||
    'mongodb://127.0.0.1:27017/eventsphere_test';
  await mongoose.connect(uri);
});

beforeEach(async () => {
  await cache.clear();
  await Promise.all(
    Object.values(mongoose.connection.collections).map((col) =>
      col.deleteMany({})
    )
  );

  const password = await bcrypt.hash('Password123', 10);
  const customer = await User.create({
    name: 'Scale User',
    email: 'scale@eventsphere.test',
    password,
    role: 'customer',
    isEmailVerified: true,
  });
  customerToken = generateToken(customer._id.toString(), customer.role);
});

afterAll(async () => {
  await cache.clear();
  await mongoose.disconnect();
});

describe('Scalability, Cache, Rate Limiting, Injection Guard & Health', () => {
  it('exposes instance metadata on GET /api/health for load-balanced routing', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.instanceId).toBeDefined();
    expect(res.body.pid).toBe(process.pid);
  });

  it('blocks NoSQL operator injection payloads and handles SQL-like search strings safely', async () => {
    const loginInjection = await request(app)
      .post('/api/auth/login')
      .send({
        email: { $ne: '' },
        password: { $gt: '' },
      });

    expect(loginInjection.status).toBe(400);
    expect(loginInjection.body.success).toBe(false);

    const searchOperator = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${customerToken}`)
      .query({ 'name[$ne]': 'test' });

    expect(searchOperator.status).toBe(400);

    const sqlStringSearch = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${customerToken}`)
      .query({ name: "Concert' OR '1'='1'; DROP TABLE events;--" });

    expect(sqlStringSearch.status).toBe(200);
    expect(sqlStringSearch.body.events).toEqual([]);
  });

  it('serves cached event listings on repeated GET /api/events and invalidates cache after booking', async () => {
    const event = await Event.create({
      eventCode: 'CACHE01',
      name: 'Redis Architecture Talk',
      venue: 'Bengaluru Tech Hub',
      category: 'Technology',
      dateTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      ticketPrice: 500,
      availableSeats: 20,
    });

    const first = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(first.status).toBe(200);
    expect(first.headers['x-cache']).toBe('MISS');

    const second = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(second.status).toBe(200);
    expect(second.headers['x-cache']).toBe('HIT');
    expect(second.body.events[0].availableSeats).toBe(20);

    const bookRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);

    const afterBooking = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(afterBooking.status).toBe(200);
    expect(afterBooking.headers['x-cache']).toBe('MISS');
    expect(afterBooking.body.events[0].availableSeats).toBe(18);
  });

  it('enforces API rate limits and returns 429 when exceeded', async () => {
    const miniApp = express();
    miniApp.use(
      createRateLimiter({
        windowMs: 60 * 1000,
        max: 3,
        message: 'Too many requests, slow down',
      })
    );
    miniApp.get('/ping', (_req, res) => res.json({ ok: true }));

    expect((await request(miniApp).get('/ping')).status).toBe(200);
    expect((await request(miniApp).get('/ping')).status).toBe(200);
    expect((await request(miniApp).get('/ping')).status).toBe(200);

    const blocked = await request(miniApp).get('/ping');
    expect(blocked.status).toBe(429);
    expect(blocked.body.success).toBe(false);
    expect(blocked.headers['ratelimit']).toBeDefined();
  });
});
