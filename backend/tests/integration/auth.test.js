process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test_secret_for_eventsphere_only';

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');
const OtpVerification = require('../../src/models/OtpVerification');
const emailService = require('../../src/services/emailService');

const TEST_DB_URI =
  process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/eventsphere_test';

let capturedOtp = null;

beforeAll(async () => {
  await mongoose.connect(TEST_DB_URI);
  await User.init();
});

beforeEach(async () => {
  capturedOtp = null;
  jest
    .spyOn(emailService, 'sendOtpEmail')
    .mockImplementation(async (_to, otp) => {
      capturedOtp = otp;
      return { messageId: 'test-message-id' };
    });
});

afterEach(async () => {
  jest.restoreAllMocks();
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('POST /api/auth/register', () => {
  it('registers an unverified customer, hashes password and OTP, and sends verification email', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Ritesh Kumar',
      email: 'ritesh@example.com',
      password: 'StrongPassword123',
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.requiresOtpVerification).toBe(true);
    expect(response.body.user.email).toBe('ritesh@example.com');
    expect(response.body.user.role).toBe('customer');
    expect(response.body.user.isEmailVerified).toBe(false);
    expect(response.body.user.password).toBeUndefined();
    expect(response.body.token).toBeUndefined();

    expect(emailService.sendOtpEmail).toHaveBeenCalledTimes(1);
    expect(capturedOtp).toMatch(/^\d{6}$/);

    const storedUser = await User.findOne({
      email: 'ritesh@example.com',
    }).select('+password');
    expect(storedUser).not.toBeNull();
    expect(storedUser.password).not.toBe('StrongPassword123');
    expect(storedUser.password.startsWith('$2')).toBe(true);

    const otpRecord = await OtpVerification.findOne({
      email: 'ritesh@example.com',
      purpose: 'EMAIL_VERIFICATION',
    });
    expect(otpRecord).not.toBeNull();
    expect(otpRecord.otpHash).not.toBe(capturedOtp);
    expect(otpRecord.otpHash.startsWith('$2')).toBe(true);
  });

  it('prevents self-assignment of admin role during public registration', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Attempt Admin',
      email: 'attacker@example.com',
      password: 'StrongPassword123',
      role: 'admin',
    });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('customer');
  });

  it('stores an optional valid WhatsApp number and rejects malformed numbers with 400', async () => {
    const badRes = await request(app).post('/api/auth/register').send({
      name: 'Bad Phone',
      email: 'badphone@example.com',
      password: 'StrongPassword123',
      whatsappNumber: 'not-a-phone',
    });
    expect(badRes.status).toBe(400);

    const okRes = await request(app).post('/api/auth/register').send({
      name: 'WhatsApp User',
      email: 'wa@example.com',
      password: 'StrongPassword123',
      whatsappNumber: '+919876543210',
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.user.whatsappNumber).toBe('+919876543210');
  });

  it('rejects duplicate email addresses with 409', async () => {
    const user = {
      name: 'Ritesh Kumar',
      email: 'ritesh@example.com',
      password: 'StrongPassword123',
    };

    await request(app).post('/api/auth/register').send(user);

    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...user, email: 'RITESH@example.com' });

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
  });

  it('rejects invalid email addresses with 400', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Ritesh',
      email: 'invalid-email',
      password: 'StrongPassword123',
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('rejects passwords shorter than 8 characters with 400', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Ritesh',
      email: 'ritesh@example.com',
      password: '123',
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('rejects missing required fields with 400', async () => {
    const response = await request(app).post('/api/auth/register').send({
      email: 'ritesh@example.com',
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });
});

describe('POST /api/auth/verify-otp & /api/auth/resend-otp', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Ritesh Kumar',
      email: 'ritesh@example.com',
      password: 'StrongPassword123',
    });
  });

  it('verifies valid OTP, marks user verified, issues JWT, and invalidates OTP', async () => {
    const verifyRes = await request(app).post('/api/auth/verify-otp').send({
      email: 'ritesh@example.com',
      otp: capturedOtp,
    });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.success).toBe(true);
    expect(verifyRes.body.user.isEmailVerified).toBe(true);
    expect(verifyRes.body.token).toBeDefined();

    const reusedRes = await request(app).post('/api/auth/verify-otp').send({
      email: 'ritesh@example.com',
      otp: capturedOtp,
    });
    expect(reusedRes.status).toBe(400);
  });

  it('rejects incorrect OTP and locks after 5 failed attempts', async () => {
    const wrongOtp = capturedOtp === '000000' ? '111111' : '000000';

    for (let i = 0; i < 4; i += 1) {
      const attempt = await request(app).post('/api/auth/verify-otp').send({
        email: 'ritesh@example.com',
        otp: wrongOtp,
      });
      expect(attempt.status).toBe(400);
    }

    const fifthAttempt = await request(app).post('/api/auth/verify-otp').send({
      email: 'ritesh@example.com',
      otp: wrongOtp,
    });
    expect(fifthAttempt.status).toBe(429);

    const validAfterLock = await request(app)
      .post('/api/auth/verify-otp')
      .send({
        email: 'ritesh@example.com',
        otp: capturedOtp,
      });
    expect(validAfterLock.status).toBe(429);
  });

  it('rejects expired OTP with 400', async () => {
    await OtpVerification.updateOne(
      { email: 'ritesh@example.com' },
      { $set: { expiresAt: new Date(Date.now() - 10_000) } }
    );

    const response = await request(app).post('/api/auth/verify-otp').send({
      email: 'ritesh@example.com',
      otp: capturedOtp,
    });

    expect(response.status).toBe(400);
  });

  it('enforces resend cooldown and issues fresh OTP after cooldown expires', async () => {
    const immediateResend = await request(app)
      .post('/api/auth/resend-otp')
      .send({ email: 'ritesh@example.com' });
    expect(immediateResend.status).toBe(429);

    await OtpVerification.updateOne(
      { email: 'ritesh@example.com' },
      { $set: { lastSentAt: new Date(Date.now() - 65_000) } }
    );

    const oldOtp = capturedOtp;
    const resendRes = await request(app)
      .post('/api/auth/resend-otp')
      .send({ email: 'ritesh@example.com' });
    expect(resendRes.status).toBe(200);
    expect(capturedOtp).toMatch(/^\d{6}$/);

    if (oldOtp !== capturedOtp) {
      const oldAttempt = await request(app).post('/api/auth/verify-otp').send({
        email: 'ritesh@example.com',
        otp: oldOtp,
      });
      expect(oldAttempt.status).toBe(400);
    }

    const newAttempt = await request(app).post('/api/auth/verify-otp').send({
      email: 'ritesh@example.com',
      otp: capturedOtp,
    });
    expect(newAttempt.status).toBe(200);
  });
});

describe('POST /api/auth/login', () => {
  const user = {
    name: 'Ritesh Kumar',
    email: 'ritesh@example.com',
    password: 'StrongPassword123',
  };

  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(user);
  });

  it('blocks login with 403 until email OTP is verified', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: user.email,
      password: user.password,
    });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('logs in with valid credentials after OTP verification and returns JWT token', async () => {
    await request(app).post('/api/auth/verify-otp').send({
      email: user.email,
      otp: capturedOtp,
    });

    const response = await request(app).post('/api/auth/login').send({
      email: user.email,
      password: user.password,
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();
    expect(response.body.user.email).toBe(user.email);
    expect(response.body.user.isEmailVerified).toBe(true);
    expect(response.body.user.password).toBeUndefined();
  });

  it('rejects an incorrect password with 401', async () => {
    await request(app).post('/api/auth/verify-otp').send({
      email: user.email,
      otp: capturedOtp,
    });

    const response = await request(app).post('/api/auth/login').send({
      email: user.email,
      password: 'WrongPassword123',
    });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it('rejects an unregistered email with 401', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'unknown@example.com',
      password: 'StrongPassword123',
    });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});
