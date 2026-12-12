require('dotenv').config();
const bcrypt = require('bcrypt');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const User = require('../models/User');

const DEMO_USERS = [
  {
    name: 'Demo Customer',
    email: process.env.DEMO_CUSTOMER_EMAIL || 'customer@eventsphere.demo',
    password: process.env.DEMO_CUSTOMER_PASSWORD || 'DemoUser@123',
    role: 'customer',
    whatsappNumber: '+919876543210',
  },
];

if (process.env.DEMO_ADMIN_EMAIL && process.env.DEMO_ADMIN_PASSWORD) {
  DEMO_USERS.push({
    name: 'Demo Admin',
    email: process.env.DEMO_ADMIN_EMAIL,
    password: process.env.DEMO_ADMIN_PASSWORD,
    role: 'admin',
    whatsappNumber: '+919876543211',
  });
}

const seedDemoUsers = async () => {
  const uri =
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/eventsphere';
  await connectDatabase(uri);

  for (const account of DEMO_USERS) {
    const email = account.email.toLowerCase().trim();
    const hashedPassword = await bcrypt.hash(account.password, 12);
    const existing = await User.findOne({ email });

    if (existing) {
      await User.updateOne(
        { _id: existing._id },
        {
          $set: {
            name: account.name,
            role: account.role,
            password: hashedPassword,
            isEmailVerified: true,
            whatsappNumber: account.whatsappNumber,
          },
        }
      );
      console.log(`Updated verified demo ${account.role}: ${email}`);
    } else {
      await User.create({
        name: account.name,
        email,
        password: hashedPassword,
        role: account.role,
        isEmailVerified: true,
        whatsappNumber: account.whatsappNumber,
      });
      console.log(`Created verified demo ${account.role}: ${email}`);
    }
  }

  await disconnectDatabase();
};

if (require.main === module) {
  seedDemoUsers().catch((error) => {
    console.error('Failed to seed demo users:', error.message);
    process.exit(1);
  });
}

module.exports = {
  DEMO_USERS,
  seedDemoUsers,
};
