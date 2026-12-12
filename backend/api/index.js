const express = require('express');
const mongoose = require('mongoose');
const app = require('../src/app');
const { connectDatabase } = require('../src/config/database');

let connectionPromise = null;

/**
 * Reuses an existing Mongoose connection across warm serverless invocations
 * and resets cached failure state so subsequent requests can recover.
 */
const ensureDatabaseConnection = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    const error = new Error(
      'MONGODB_URI environment variable is not configured.'
    );
    error.statusCode = 503;
    throw error;
  }

  if (!connectionPromise) {
    connectionPromise = connectDatabase(uri).catch((error) => {
      connectionPromise = null;
      throw error;
    });
  }

  return connectionPromise;
};

const vercelApp = express();

vercelApp.use(async (req, res, next) => {
  const reqPath = (req.url || '').split('?')[0];
  if (reqPath === '/api/health' || reqPath === '/health') {
    return next();
  }

  try {
    await ensureDatabaseConnection();
    return next();
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: error.message || 'Database connection unavailable.',
    });
  }
});

vercelApp.use(app);

module.exports = vercelApp;
