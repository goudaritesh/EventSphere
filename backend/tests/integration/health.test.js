const request = require('supertest');
const app = require('../../src/app');

describe('GET /api/health', () => {
  it('returns 200 and service status payload', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: 'EventSphere API is running',
    });
  });
});
