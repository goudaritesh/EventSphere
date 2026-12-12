const request = require('supertest');
const app = require('../../src/app');
const {
  connectDatabase,
  disconnectDatabase,
} = require('../../src/config/database');

const TEST_URI =
  process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/eventsphere_test';

describe('GET /api/health', () => {
  afterAll(async () => {
    await disconnectDatabase();
  });

  it('returns 200 and service status payload', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      message: 'EventSphere API is running',
    });
    expect(response.body.instanceId).toBeDefined();
    expect(typeof response.body.pid).toBe('number');
  });

  it('returns 503 on GET /api/health/warm when database is disconnected', async () => {
    await disconnectDatabase();
    const response = await request(app).get('/api/health/warm');

    expect(response.status).toBe(503);
    expect(response.body.success).toBe(false);
    expect(response.body.database).toBe('disconnected');
  });

  it('returns 200 on GET /api/health/warm when database ping succeeds', async () => {
    await connectDatabase(TEST_URI);
    const response = await request(app).get('/api/health/warm');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      database: 'connected',
    });
    expect(typeof response.body.latencyMs).toBe('number');
  });
});
