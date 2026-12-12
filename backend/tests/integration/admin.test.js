const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test_secret_for_eventsphere_only';

const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const generateToken = require('../../src/utils/generateToken');
const cache = require('../../src/utils/cache');

let adminToken;
let customerToken;
let customerUser;
let secondCustomer;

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

  const hashedPassword = await bcrypt.hash('Password123', 10);

  const adminUser = await User.create({
    name: 'Admin BI',
    email: 'admin@eventsphere.test',
    password: hashedPassword,
    role: 'admin',
    isEmailVerified: true,
  });

  customerUser = await User.create({
    name: 'Alice Customer',
    email: 'alice@eventsphere.test',
    password: hashedPassword,
    role: 'customer',
    isEmailVerified: true,
  });

  secondCustomer = await User.create({
    name: 'Bob Customer',
    email: 'bob@eventsphere.test',
    password: hashedPassword,
    role: 'customer',
    isEmailVerified: true,
  });

  adminToken = generateToken(adminUser._id.toString(), adminUser.role);

  customerToken = generateToken(customerUser._id.toString(), customerUser.role);
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('Admin BI, Inventory, Analytics, Bookings & Customers API', () => {
  const daysFromNow = (days) =>
    new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  it('rejects unauthenticated requests (401) and customer access (403)', async () => {
    const endpoints = [
      '/api/admin/dashboard',
      '/api/admin/inventory',
      '/api/admin/inventory/alerts',
      '/api/admin/analytics/revenue',
      '/api/admin/analytics/bookings',
      '/api/admin/analytics/events',
      '/api/admin/bookings',
      '/api/admin/customers',
      '/api/admin/notifications',
    ];

    for (const url of endpoints) {
      const noAuth = await request(app).get(url);
      expect(noAuth.status).toBe(401);

      const asCustomer = await request(app)
        .get(url)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(asCustomer.status).toBe(403);
    }
  });

  it('computes revenue from confirmed booking totalPrice, excludes cancelled bookings, and applies date filters', async () => {
    const confEvent = await Event.create({
      eventCode: 'BI001',
      name: 'Cloud Summit',
      venue: 'Mumbai NSCI Dome',
      category: 'Conference',
      dateTime: daysFromNow(10),
      ticketPrice: 900, // Later changed from 500 -> should NOT affect stored booking.totalPrice
      availableSeats: 50,
    });

    await Booking.create([
      {
        user: customerUser._id,
        event: confEvent._id,
        tickets: 2,
        ticketPriceAtBooking: 500,
        totalPrice: 1000,
        bookedAt: daysAgo(1),
        status: 'confirmed',
      },
      {
        user: secondCustomer._id,
        event: confEvent._id,
        tickets: 3,
        ticketPriceAtBooking: 500,
        totalPrice: 1500,
        bookedAt: daysAgo(45),
        status: 'confirmed',
      },
      {
        user: customerUser._id,
        event: confEvent._id,
        tickets: 4,
        ticketPriceAtBooking: 500,
        totalPrice: 2000,
        bookedAt: daysAgo(1),
        status: 'cancelled',
      },
    ]);

    const allDash = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(allDash.status).toBe(200);
    expect(allDash.body.kpis.totalRevenue).toBe(2500);
    expect(allDash.body.kpis.ticketsSold).toBe(5);
    expect(allDash.body.kpis.cancelledTickets).toBe(4);
    expect(allDash.body.kpis.availableSeats).toBe(50);

    const last7Res = await request(app)
      .get('/api/admin/analytics/revenue')
      .query({ range: '7d' })
      .set('Authorization', `Bearer ${adminToken}`);

    expect(last7Res.status).toBe(200);
    expect(last7Res.body.summary.totalRevenue).toBe(1000);
    expect(last7Res.body.summary.ticketsSold).toBe(2);
    expect(last7Res.body.summary.cancelledBookings).toBe(1);

    const invalidDateRes = await request(app)
      .get('/api/admin/analytics/revenue')
      .query({
        range: 'custom',
        startDate: '2027-05-10',
        endDate: '2027-05-01',
      })
      .set('Authorization', `Bearer ${adminToken}`);

    expect(invalidDateRes.status).toBe(400);
  });

  it('reconciles inventory capacity, excludes cancelled seats from sold count, flags low-stock/sold-out alerts, and logs add-seats', async () => {
    const lowStockEvent = await Event.create({
      eventCode: 'INV01',
      name: 'Indie Night',
      venue: 'Pune Stadium',
      category: 'Concert',
      dateTime: daysFromNow(5),
      ticketPrice: 400,
      availableSeats: 5,
    });

    const soldOutEvent = await Event.create({
      eventCode: 'INV02',
      name: 'Champions Cup',
      venue: 'Delhi Arena',
      category: 'Sports',
      dateTime: daysFromNow(8),
      ticketPrice: 600,
      availableSeats: 0,
    });

    await Event.create({
      eventCode: 'INV03',
      name: 'JS Meetup',
      venue: 'Bengaluru Hub',
      category: 'Technology',
      dateTime: daysFromNow(12),
      ticketPrice: 300,
      availableSeats: 120,
    });

    await Booking.create([
      {
        user: customerUser._id,
        event: lowStockEvent._id,
        tickets: 45,
        ticketPriceAtBooking: 400,
        totalPrice: 18000,
        status: 'confirmed',
      },
      {
        user: secondCustomer._id,
        event: lowStockEvent._id,
        tickets: 10,
        ticketPriceAtBooking: 400,
        totalPrice: 4000,
        status: 'cancelled',
      },
      {
        user: customerUser._id,
        event: soldOutEvent._id,
        tickets: 50,
        ticketPriceAtBooking: 600,
        totalPrice: 30000,
        status: 'confirmed',
      },
    ]);

    const invRes = await request(app)
      .get('/api/admin/inventory')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(invRes.status).toBe(200);
    const invLow = invRes.body.items.find((i) => i.eventCode === 'INV01');
    const invSold = invRes.body.items.find((i) => i.eventCode === 'INV02');
    const invOk = invRes.body.items.find((i) => i.eventCode === 'INV03');

    expect(invLow.soldTickets).toBe(45);
    expect(invLow.availableSeats).toBe(5);
    expect(invLow.capacity).toBe(50);
    expect(invLow.status).toBe('low_stock');

    expect(invSold.status).toBe('sold_out');
    expect(invOk.status).toBe('available');

    const alertsRes = await request(app)
      .get('/api/admin/inventory/alerts')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(alertsRes.status).toBe(200);
    expect(alertsRes.body.lowStockEvents).toHaveLength(1);
    expect(alertsRes.body.soldOutEvents).toHaveLength(1);

    const addSeatsRes = await request(app)
      .post(`/api/events/${lowStockEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 30 });

    expect(addSeatsRes.status).toBe(200);
    expect(addSeatsRes.body.event.availableSeats).toBe(35);

    const invAfterRes = await request(app)
      .get('/api/admin/inventory')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(invAfterRes.body.logs.length).toBeGreaterThanOrEqual(1);
    expect(invAfterRes.body.logs[0].action).toBe('ADD_SEATS');
    expect(invAfterRes.body.logs[0].quantity).toBe(30);
    expect(invAfterRes.body.logs[0].previousAvailableSeats).toBe(5);
    expect(invAfterRes.body.logs[0].newAvailableSeats).toBe(35);
  });

  it('returns booking analytics, event performance & forecast, bookings list, customer metrics, and operational notifications', async () => {
    const evt = await Event.create({
      eventCode: 'GEO01',
      name: 'AI Summit',
      venue: 'Mumbai NSCI Dome',
      category: 'Technology',
      dateTime: daysFromNow(2),
      ticketPrice: 1000,
      availableSeats: 8,
    });

    const booking = await Booking.create({
      user: customerUser._id,
      event: evt._id,
      tickets: 2,
      ticketPriceAtBooking: 1000,
      totalPrice: 2000,
      status: 'confirmed',
    });

    const bookingAnalytics = await request(app)
      .get('/api/admin/analytics/bookings')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(bookingAnalytics.status).toBe(200);
    expect(bookingAnalytics.body.statusBreakdown).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ status: 'confirmed', count: 1 }),
      ])
    );
    expect(bookingAnalytics.body.geoVenuePerformance.length).toBeGreaterThan(0);

    const eventAnalytics = await request(app)
      .get('/api/admin/analytics/events')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(eventAnalytics.status).toBe(200);
    expect(eventAnalytics.body.topEvents[0].eventCode).toBe('GEO01');
    expect(eventAnalytics.body.demandForecast[0].method).toBe(
      'historical_velocity_baseline'
    );

    const bookingsRes = await request(app)
      .get('/api/admin/bookings')
      .query({ q: 'Alice', status: 'confirmed' })
      .set('Authorization', `Bearer ${adminToken}`);
    expect(bookingsRes.status).toBe(200);
    expect(bookingsRes.body.bookings).toHaveLength(1);
    expect(bookingsRes.body.bookings[0]._id).toBe(booking._id.toString());

    const customersRes = await request(app)
      .get('/api/admin/customers')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(customersRes.status).toBe(200);
    const alice = customersRes.body.customers.find(
      (c) => c.email === 'alice@eventsphere.test'
    );
    expect(alice.totalBookings).toBe(1);
    expect(alice.totalTickets).toBe(2);
    expect(alice.totalSpent).toBe(2000);

    const notifRes = await request(app)
      .get('/api/admin/notifications')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(notifRes.status).toBe(200);
    expect(
      notifRes.body.operationalAlerts.some((a) => a.type === 'LOW_STOCK')
    ).toBe(true);
    expect(
      notifRes.body.operationalAlerts.some((a) => a.type === 'EVENT_SOON')
    ).toBe(true);
  });
});
