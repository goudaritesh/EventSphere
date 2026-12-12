const os = require('os');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');

const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const cache = require('./utils/cache');
const { openApiSpec, renderSwaggerHtml } = require('./docs/openapi');
const { sanitizeRequest } = require('./middleware/sanitizeMiddleware');
const { apiLimiter } = require('./middleware/rateLimitMiddleware');
const {
  notFoundHandler,
  errorHandler,
} = require('./middleware/errorMiddleware');

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set('trust proxy', 1);
app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        allowedOrigins.includes('*')
      ) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(sanitizeRequest);
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}
app.use('/api', apiLimiter);

const buildHealthPayload = (extra = {}) => ({
  success: true,
  message: 'EventSphere API is running',
  instanceId: process.env.INSTANCE_ID || os.hostname(),
  pid: process.pid,
  cacheBackend: cache.getStats().backend,
  ...extra,
});

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(buildHealthPayload());
});

app.get('/api/health/warm', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const start = Date.now();

  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return res.status(503).json({
      ...buildHealthPayload({
        success: false,
        message: 'EventSphere database is not connected',
        database: 'disconnected',
      }),
    });
  }

  try {
    await mongoose.connection.db.admin().ping();
    return res.status(200).json(
      buildHealthPayload({
        message: 'EventSphere API and database are warm',
        database: 'connected',
        latencyMs: Date.now() - start,
      })
    );
  } catch {
    return res.status(503).json({
      ...buildHealthPayload({
        success: false,
        message: 'EventSphere database ping failed',
        database: 'disconnected',
      }),
    });
  }
});

app.get('/api/docs.json', (_req, res) => {
  res.status(200).json(openApiSpec);
});

app.get('/api/docs', (_req, res) => {
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://unpkg.com; style-src 'self' 'unsafe-inline' https://unpkg.com; img-src 'self' data: https:;"
  );
  res.status(200).type('html').send(renderSwaggerHtml());
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
