const {
  getUserNotifications,
  markAllNotificationsRead,
} = require('../services/notificationService');

const getMyNotifications = async (req, res, next) => {
  try {
    const { notifications, unreadCount } = await getUserNotifications(
      req.user._id
    );

    return res.status(200).json({
      success: true,
      count: notifications.length,
      unreadCount,
      notifications,
    });
  } catch (error) {
    return next(error);
  }
};

const markNotificationsRead = async (req, res, next) => {
  try {
    await markAllNotificationsRead(req.user._id);

    return res.status(200).json({
      success: true,
      message: 'Notifications marked as read',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getMyNotifications,
  markNotificationsRead,
};
