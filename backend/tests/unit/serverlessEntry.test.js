const express = require('express');
const request = require('supertest');

describe('Vercel serverless entrypoint (backend/api/index.js)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
    delete process.env.MONGODB_URI;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('serves /api/health without requiring MONGODB_URI', async () => {
    const mockApp = express();
    mockApp.get('/api/health', (_req, res) =>
      res
        .status(200)
        .json({ success: true, message: 'EventSphere API is running' })
    );

    const mockConnectDatabase = jest.fn();

    jest.doMock('../../src/app', () => mockApp);
    jest.doMock('../../src/config/database', () => ({
      connectDatabase: mockConnectDatabase,
    }));
    jest.doMock('mongoose', () => ({
      connection: { readyState: 0 },
    }));

    const handler = require('../../api/index');
    const res = await request(handler).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockConnectDatabase).not.toHaveBeenCalled();
  });

  it('returns 503 with clear error when MONGODB_URI is missing for data routes', async () => {
    const mockApp = express();
    mockApp.get('/api/events', (_req, res) =>
      res.status(200).json({ ok: true })
    );

    jest.doMock('../../src/app', () => mockApp);
    jest.doMock('../../src/config/database', () => ({
      connectDatabase: jest.fn(),
    }));
    jest.doMock('mongoose', () => ({
      connection: { readyState: 0 },
    }));

    const handler = require('../../api/index');
    const res = await request(handler).get('/api/events');

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/MONGODB_URI/i);
  });

  it('connects once per cold start and retries if initial connection fails', async () => {
    process.env.MONGODB_URI = 'mongodb+srv://cluster.example.com/eventsphere';

    const mockApp = express();
    mockApp.get('/api/events', (_req, res) =>
      res.status(200).json({ ok: true })
    );

    const mockMongoose = { connection: { readyState: 0 } };
    const mockConnectDatabase = jest
      .fn()
      .mockRejectedValueOnce(new Error('Temporary DNS error'))
      .mockImplementationOnce(async () => {
        mockMongoose.connection.readyState = 1;
        return mockMongoose.connection;
      });

    jest.doMock('../../src/app', () => mockApp);
    jest.doMock('../../src/config/database', () => ({
      connectDatabase: mockConnectDatabase,
    }));
    jest.doMock('mongoose', () => mockMongoose);

    const handler = require('../../api/index');

    const first = await request(handler).get('/api/events');
    expect(first.status).toBe(503);
    expect(mockConnectDatabase).toHaveBeenCalledTimes(1);

    const second = await request(handler).get('/api/events');
    expect(second.status).toBe(200);
    expect(mockConnectDatabase).toHaveBeenCalledTimes(2);

    const third = await request(handler).get('/api/events');
    expect(third.status).toBe(200);
    expect(mockConnectDatabase).toHaveBeenCalledTimes(2);
  });
});
