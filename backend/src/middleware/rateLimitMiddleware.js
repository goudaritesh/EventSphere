const { rateLimit } = require('express-rate-limit');
const { getRedisClient } = require('../utils/cache');

const isTestEnv = () => process.env.NODE_ENV === 'test';

const createDistributedStore = (prefix) => {
  if (isTestEnv() || !process.env.REDIS_URL) {
    return undefined;
  }

  const client = getRedisClient();
  if (!client) {
    return undefined;
  }

  try {
    const { RedisStore } = require('rate-limit-redis');
    return new RedisStore({
      prefix: `rl:${prefix}:`,
      sendCommand: (...args) => client.call(...args),
    });
  } catch {
    return undefined;
  }
};

const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 300,
  message = 'Too many requests, please try again later.',
  skip,
  prefix = 'api',
} = {}) => {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    passOnStoreError: true,
    store: createDistributedStore(prefix),
    skip,
    handler: (_req, res) => {
      return res.status(429).json({
        success: false,
        message,
      });
    },
  });
};

const apiLimiter = createRateLimiter({
  prefix: 'api',
  windowMs: 15 * 60 * 1000,
  max: isTestEnv() ? 5000 : Number(process.env.RATE_LIMIT_MAX || 300),
  message: 'Too many API requests from this IP, please try again shortly.',
  skip: (req) =>
    req.path === '/health' ||
    req.path === '/health/warm' ||
    req.path.startsWith('/docs'),
});

const authLimiter = createRateLimiter({
  prefix: 'auth',
  windowMs: 15 * 60 * 1000,
  max: isTestEnv() ? 1000 : Number(process.env.AUTH_RATE_LIMIT_MAX || 30),
  message: 'Too many authentication attempts, please wait and try again.',
});

const bookingLimiter = createRateLimiter({
  prefix: 'booking',
  windowMs: 60 * 1000,
  max: isTestEnv() ? 1000 : Number(process.env.BOOKING_RATE_LIMIT_MAX || 40),
  message: 'Booking rate limit exceeded, please wait a moment and retry.',
});

module.exports = {
  createRateLimiter,
  apiLimiter,
  authLimiter,
  bookingLimiter,
};
