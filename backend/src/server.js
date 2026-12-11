require('dotenv').config();
const app = require('./app');
const { connectDatabase } = require('./config/database');

const PORT = process.env.PORT || 5000;
const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/eventsphere';

const startServer = async () => {
  try {
    await connectDatabase(MONGODB_URI);
    console.log('Connected to MongoDB');

    app.listen(PORT, () => {
      console.log(`EventSphere server listening on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start EventSphere server:', error.message);
    process.exit(1);
  }
};

startServer();
