const request = require('supertest');
const app = require('../../src/app');

describe('OpenAPI / Swagger documentation endpoints', () => {
  it('serves OpenAPI 3.0 JSON specification at GET /api/docs.json', async () => {
    const res = await request(app).get('/api/docs.json');

    expect(res.status).toBe(200);
    expect(res.body.openapi).toMatch(/^3\./);
    expect(res.body.info?.title).toMatch(/EventSphere/i);
    expect(res.body.paths).toBeDefined();
    expect(res.body.paths['/api/auth/login']).toBeDefined();
    expect(res.body.paths['/api/events']).toBeDefined();
    expect(res.body.paths['/api/events/{id}/book']).toBeDefined();
  });

  it('serves Swagger UI HTML at GET /api/docs', async () => {
    const res = await request(app).get('/api/docs');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('SwaggerUIBundle');
    expect(res.text).toContain('/api/docs.json');
  });
});
