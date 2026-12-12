const mongoose = require('mongoose');

/**
 * Connects Mongoose to the provided MongoDB URI.
 * @param {string} uri - MongoDB connection string.
 */
const connectDatabase = async (uri) => {
  if (!uri) {
    throw new Error('MongoDB connection URI is required.');
  }
  await mongoose.connect(uri, {
    maxPoolSize: Number(process.env.DB_MAX_POOL_SIZE || 20),
    minPoolSize: Number(process.env.DB_MIN_POOL_SIZE || 2),
    serverSelectionTimeoutMS: 5000,
  });
  return mongoose.connection;
};

/**
 * Gracefully closes the active Mongoose connection.
 */
const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

module.exports = {
  connectDatabase,
  disconnectDatabase,
};
