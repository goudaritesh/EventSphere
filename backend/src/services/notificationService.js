const Notification = require('../models/Notification');

const createNotification = async ({
  userId,
  audience = 'customer',
  type,
  title,
  message,
  bookingId,
  eventId,
}) => {
  return Notification.create({
    user: userId,
    audience,
    type,
    title,
    message,
    booking: bookingId,
    event: eventId,
  });
};

const getUserNotifications = async (userId) => {
  const query = { user: userId, audience: { $ne: 'admin' } };
  const [notifications, unreadCount] = await Promise.all([
    Notification.find(query).sort({ createdAt: -1 }).limit(30),
    Notification.countDocuments({ ...query, isRead: false }),
  ]);

  return { notifications, unreadCount };
};

const markAllNotificationsRead = async (userId) => {
  await Notification.updateMany(
    { user: userId, audience: { $ne: 'admin' }, isRead: false },
    { $set: { isRead: true } }
  );
};

module.exports = {
  createNotification,
  getUserNotifications,
  markAllNotificationsRead,
};
