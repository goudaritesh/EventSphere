const { rateLimit } = require('express-rate-limit');

const isTestEnv = () => process.env.NODE_ENV === 'test';

const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 300,
  message = 'Too many requests, please try again later.',
  skip,
} = {}) => {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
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
  windowMs: 15 * 60 * 1000,
  max: isTestEnv() ? 5000 : Number(process.env.RATE_LIMIT_MAX || 300),
  message: 'Too many API requests from this IP, please try again shortly.',
  skip: (req) => req.path === '/health',
});

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: isTestEnv() ? 1000 : Number(process.env.AUTH_RATE_LIMIT_MAX || 30),
  message: 'Too many authentication attempts, please wait and try again.',
});

const bookingLimiter = createRateLimiter({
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
