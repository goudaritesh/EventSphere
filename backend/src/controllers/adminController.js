const adminService = require('../services/adminService');

const respondWith = (serviceFn) => async (req, res, next) => {
  try {
    const data = await serviceFn(req);
    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getDashboard: respondWith((req) =>
    adminService.getDashboardOverview(req.query)
  ),
  getInventory: respondWith((req) =>
    adminService.getInventoryReport(req.query)
  ),
  getInventoryAlerts: respondWith(() => adminService.getInventoryAlerts()),
  getRevenueAnalytics: respondWith((req) =>
    adminService.getRevenueAnalytics(req.query)
  ),
  getBookingAnalytics: respondWith((req) =>
    adminService.getBookingAnalytics(req.query)
  ),
  getEventAnalytics: respondWith((req) =>
    adminService.getEventPerformanceAnalytics(req.query)
  ),
  getBookings: respondWith((req) => adminService.getAdminBookings(req.query)),
  getCustomers: respondWith((req) => adminService.getAdminCustomers(req.query)),
  getNotifications: respondWith(() => adminService.getAdminNotifications()),
  markNotificationsRead: respondWith(async () => {
    await adminService.markAdminNotificationsRead();
    return { message: 'Admin notifications marked as read' };
  }),
};
