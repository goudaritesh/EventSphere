import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const backendDir = path.resolve(process.cwd(), '../backend');
const mongoose = require(path.join(backendDir, 'node_modules/mongoose'));
const bcrypt = require(path.join(backendDir, 'node_modules/bcrypt'));
const User = require(path.join(backendDir, 'src/models/User'));
const Event = require(path.join(backendDir, 'src/models/Event'));
const Booking = require(path.join(backendDir, 'src/models/Booking'));
const Notification = require(path.join(backendDir, 'src/models/Notification'));
const InventoryLog = require(path.join(backendDir, 'src/models/InventoryLog'));
const { buildSeedEvents } = require(
  path.join(backendDir, 'src/utils/seedEvents')
);

const E2E_MONGO_URI =
  process.env.E2E_MONGODB_URI || 'mongodb://127.0.0.1:27017/eventsphere_e2e';

export default async function globalSetup() {
  await mongoose.connect(E2E_MONGO_URI, { serverSelectionTimeoutMS: 8000 });

  await Promise.all([
    User.deleteMany({}),
    Event.deleteMany({}),
    Booking.deleteMany({}),
    Notification.deleteMany({}),
    InventoryLog.deleteMany({}),
  ]);

  const [customerHash, adminHash] = await Promise.all([
    bcrypt.hash('DemoUser@123', 10),
    bcrypt.hash('DemoAdmin@123', 10),
  ]);

  await User.insertMany([
    {
      name: 'Demo Customer',
      email: 'customer@eventsphere.demo',
      password: customerHash,
      role: 'customer',
      isEmailVerified: true,
      whatsappNumber: '+919876543210',
    },
    {
      name: 'Demo Admin',
      email: 'admin@eventsphere.demo',
      password: adminHash,
      role: 'admin',
      isEmailVerified: true,
      whatsappNumber: '+919876543211',
    },
  ]);

  const events = buildSeedEvents(24).map((evt, index) =>
    index === 0
      ? {
          ...evt,
          eventCode: 'E2E1001',
          name: 'Indie Night E2E Live',
          availableSeats: 20,
          ticketPrice: 499,
        }
      : evt
  );

  await Event.insertMany(events);
  await mongoose.disconnect();
}
