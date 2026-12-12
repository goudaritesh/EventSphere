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
const emailService = require('../../src/services/emailService');

const TEST_DB_URI =
  process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/eventsphere_test';

let customerToken;
let anotherCustomerToken;
let customer;
let event;

const futureDate = (daysAhead = 30) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

const baseEventData = () => ({
  eventCode: 'EVT100',
  name: 'JavaScript Developer Conference',
  venue: 'Bhubaneswar Convention Centre',
  category: 'Conference',
  dateTime: futureDate(30),
  ticketPrice: 500,
  availableSeats: 10,
});

beforeAll(async () => {
  await mongoose.connect(TEST_DB_URI);
  await Event.init();
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }

  const password = await bcrypt.hash('Password123', 10);

  customer = await User.create({
    name: 'Test Customer',
    email: 'customer@example.com',
    password,
    role: 'customer',
    whatsappNumber: '+919876543210',
  });

  const anotherCustomer = await User.create({
    name: 'Another Customer',
    email: 'another@example.com',
    password,
    role: 'customer',
  });

  customerToken = jwt.sign(
    { userId: customer._id.toString(), role: 'customer' },
    process.env.JWT_SECRET
  );

  anotherCustomerToken = jwt.sign(
    { userId: anotherCustomer._id.toString(), role: 'customer' },
    process.env.JWT_SECRET
  );

  event = await Event.create(baseEventData());
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('POST /api/events/:id/book', () => {
  it('books tickets, stores QR code, sends email, builds wa.me link, and creates in-app notification', async () => {
    const emailSpy = jest
      .spyOn(emailService, 'sendBookingTicketEmail')
      .mockResolvedValue({ messageId: 'mail-1' });

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.booking.tickets).toBe(2);
    expect(response.body.booking.ticketPriceAtBooking).toBe(500);
    expect(response.body.booking.totalPrice).toBe(1000);
    expect(response.body.booking.status).toBe('confirmed');
    expect(response.body.booking.bookedAt).toBeDefined();
    expect(response.body.booking.qrCodeDataUrl).toMatch(
      /^data:image\/png;base64,/
    );
    expect(response.body.booking.notifications.whatsappShareUrl).toMatch(
      /^https:\/\/wa\.me\/919876543210\?text=/
    );
    expect(emailSpy).toHaveBeenCalledTimes(1);

    const notifRes = await request(app)
      .get('/api/notifications/me')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.notifications).toHaveLength(1);
    expect(notifRes.body.notifications[0].type).toBe('BOOKING_CONFIRMED');

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.availableSeats).toBe(8);
  });

  it('still confirms booking even if email notification delivery fails', async () => {
    jest
      .spyOn(emailService, 'sendBookingTicketEmail')
      .mockRejectedValue(new Error('SMTP offline'));

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(201);
    expect(response.body.booking.status).toBe('confirmed');
  });

  it('preserves the original booking price after event ticketPrice changes', async () => {
    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 2 });

    await Event.findByIdAndUpdate(event._id, { ticketPrice: 750 });

    const savedBooking = await Booking.findById(response.body.booking._id);
    expect(savedBooking.ticketPriceAtBooking).toBe(500);
    expect(savedBooking.totalPrice).toBe(1000);
  });

  it('rejects zero, negative, and decimal ticket quantities with 400', async () => {
    const zeroRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 0 });
    expect(zeroRes.status).toBe(400);

    const negRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: -2 });
    expect(negRes.status).toBe(400);

    const decRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 1.5 });
    expect(decRes.status).toBe(400);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.availableSeats).toBe(10);
  });

  it('rejects booking more tickets than available without changing seats', async () => {
    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 11 });

    expect(response.status).toBe(400);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.availableSeats).toBe(10);
  });

  it('rejects unauthenticated booking requests with 401', async () => {
    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .send({ tickets: 2 });

    expect(response.status).toBe(401);
  });

  it('returns 404 for non-existent events', async () => {
    const missingId = new mongoose.Types.ObjectId();
    const response = await request(app)
      .post(`/api/events/${missingId}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(404);
  });

  it('rejects booking a past event with 400', async () => {
    const pastEvent = await Event.create({
      ...baseEventData(),
      eventCode: 'EVT101',
      dateTime: new Date('2020-01-01T10:00:00.000Z'),
    });

    const response = await request(app)
      .post(`/api/events/${pastEvent._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(400);
  });

  it('prevents overselling when two customers book remaining seats concurrently', async () => {
    await Event.findByIdAndUpdate(event._id, { availableSeats: 5 });

    const results = await Promise.all([
      request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ tickets: 4 }),
      request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${anotherCustomerToken}`)
        .send({ tickets: 4 }),
    ]);

    const successCount = results.filter((res) => res.status === 201).length;
    const rejectedCount = results.filter((res) => res.status === 400).length;

    expect(successCount).toBe(1);
    expect(rejectedCount).toBe(1);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.availableSeats).toBe(1);
    expect(await Booking.countDocuments({ status: 'confirmed' })).toBe(1);
  });

  it('allows only one customer to win when availableSeats is 1 and two book simultaneously', async () => {
    await Event.findByIdAndUpdate(event._id, { availableSeats: 1 });

    const results = await Promise.all([
      request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ tickets: 1 }),
      request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${anotherCustomerToken}`)
        .send({ tickets: 1 }),
    ]);

    expect(results.filter((res) => res.status === 201)).toHaveLength(1);
    expect(results.filter((res) => res.status === 400)).toHaveLength(1);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.availableSeats).toBe(0);
    expect(await Booking.countDocuments({ status: 'confirmed' })).toBe(1);
  });

  it('prevents duplicate bookings when the same Idempotency-Key is retried', async () => {
    const first = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .set('Idempotency-Key', 'idem-abc-123')
      .send({ tickets: 2 });

    const retry = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .set('Idempotency-Key', 'idem-abc-123')
      .send({ tickets: 2 });

    expect(first.status).toBe(201);
    expect([200, 201]).toContain(retry.status);
    expect(retry.body.booking._id).toBe(first.body.booking._id);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.availableSeats).toBe(8);
    expect(await Booking.countDocuments({ status: 'confirmed' })).toBe(1);
  });
});

describe('GET /api/bookings/me', () => {
  it('returns only the authenticated customer bookings with populated event details', async () => {
    await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 2 });

    const ownRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(ownRes.status).toBe(200);
    expect(ownRes.body.bookings).toHaveLength(1);
    expect(ownRes.body.bookings[0].tickets).toBe(2);
    expect(ownRes.body.bookings[0].event.eventCode).toBe('EVT100');

    const otherRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${anotherCustomerToken}`);

    expect(otherRes.status).toBe(200);
    expect(otherRes.body.bookings).toHaveLength(0);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  let booking;

  beforeEach(async () => {
    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 2 });

    booking = response.body.booking;
  });

  it('cancels a booking, keeps the record, restores available seats, and sends cancellation notification', async () => {
    const cancelEmailSpy = jest
      .spyOn(emailService, 'sendBookingCancellationEmail')
      .mockResolvedValue({ messageId: 'cancel-mail-1' });

    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`);

    expect(response.status).toBe(200);
    expect(response.body.booking.status).toBe('cancelled');
    expect(cancelEmailSpy).toHaveBeenCalledTimes(1);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.availableSeats).toBe(10);

    const notifRes = await request(app)
      .get('/api/notifications/me')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(
      notifRes.body.notifications.some((n) => n.type === 'BOOKING_CANCELLED')
    ).toBe(true);

    const retainedBooking = await Booking.findById(booking._id);
    expect(retainedBooking).not.toBeNull();
    expect(retainedBooking.status).toBe('cancelled');
  });

  it('prevents another user from cancelling the booking with 403', async () => {
    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set('Authorization', `Bearer ${anotherCustomerToken}`);

    expect(response.status).toBe(403);
  });

  it('prevents cancelling a booking twice and restores seats only once', async () => {
    await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`);

    const second = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`);

    expect(second.status).toBe(400);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.availableSeats).toBe(10);
  });

  it('handles concurrent cancellation requests safely without double-restoring seats', async () => {
    const results = await Promise.all([
      request(app)
        .post(`/api/bookings/${booking._id}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`),
      request(app)
        .post(`/api/bookings/${booking._id}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`),
    ]);

    const okCount = results.filter((res) => res.status === 200).length;
    const rejectCount = results.filter((res) => res.status === 400).length;

    expect(okCount).toBe(1);
    expect(rejectCount).toBe(1);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.availableSeats).toBe(10);
  });

  it('rejects cancellation after the event has started', async () => {
    await Event.findByIdAndUpdate(event._id, {
      dateTime: new Date(Date.now() - 60_000),
    });

    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`);

    expect(response.status).toBe(400);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.availableSeats).toBe(8);
  });
});
