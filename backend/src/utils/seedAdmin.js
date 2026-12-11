require('dotenv').config();
const bcrypt = require('bcrypt');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const User = require('../models/User');

const seedAdmin = async () => {
  const uri =
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/eventsphere';
  const name = process.env.ADMIN_NAME || 'EventSphere Admin';
  const email = (process.env.ADMIN_EMAIL || 'admin@eventsphere.local')
    .toLowerCase()
    .trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!password || password.length < 8) {
    throw new Error(
      'ADMIN_PASSWORD environment variable (min 8 chars) is required to seed an admin.'
    );
  }

  await connectDatabase(uri);

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`Admin account already exists for ${email}`);
    await disconnectDatabase();
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  await User.create({
    name,
    email,
    password: hashedPassword,
    role: 'admin',
  });

  console.log(`Admin account created for ${email}`);
  await disconnectDatabase();
};

seedAdmin().catch(async (error) => {
  console.error('Failed to seed admin:', error.message);
  await disconnectDatabase();
  process.exit(1);
});
