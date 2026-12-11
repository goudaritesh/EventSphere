process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test_secret_for_eventsphere_only';

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');

const TEST_DB_URI =
  process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/eventsphere_test';

beforeAll(async () => {
  await mongoose.connect(TEST_DB_URI);
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('POST /api/auth/register', () => {
  it('registers a new customer, hashes the password, and returns a JWT token', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Ritesh Kumar',
      email: 'ritesh@example.com',
      password: 'StrongPassword123',
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.user.email).toBe('ritesh@example.com');
    expect(response.body.user.role).toBe('customer');
    expect(response.body.user.password).toBeUndefined();
    expect(response.body.token).toBeDefined();

    const storedUser = await User.findOne({ email: 'ritesh@example.com' }).select(
      '+password'
    );
    expect(storedUser).not.toBeNull();
    expect(storedUser.password).not.toBe('StrongPassword123');
    expect(storedUser.password.startsWith('$2')).toBe(true);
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

describe('POST /api/auth/login', () => {
  const user = {
    name: 'Ritesh Kumar',
    email: 'ritesh@example.com',
    password: 'StrongPassword123',
  };

  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(user);
  });

  it('logs in with valid credentials and returns JWT token', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: user.email,
      password: user.password,
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();
    expect(response.body.user.email).toBe(user.email);
    expect(response.body.user.password).toBeUndefined();
  });

  it('rejects an incorrect password with 401', async () => {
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
