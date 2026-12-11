const Notification = require('../models/Notification');

const createNotification = async ({
  userId,
  type,
  title,
  message,
  bookingId,
}) => {
  return Notification.create({
    user: userId,
    type,
    title,
    message,
    booking: bookingId,
  });
};

const getUserNotifications = async (userId) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ user: userId }).sort({ createdAt: -1 }).limit(30),
    Notification.countDocuments({ user: userId, isRead: false }),
  ]);

  return { notifications, unreadCount };
};

const markAllNotificationsRead = async (userId) => {
  await Notification.updateMany(
    { user: userId, isRead: false },
    { $set: { isRead: true } }
  );
};

module.exports = {
  createNotification,
  getUserNotifications,
  markAllNotificationsRead,
};
