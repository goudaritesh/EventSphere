const request = require('supertest');
const app = require('../../src/app');

describe('GET /api/health', () => {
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
});
