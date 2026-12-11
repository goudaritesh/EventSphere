const express = require('express');
const adminController = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/dashboard', adminController.getDashboard);
router.get('/inventory', adminController.getInventory);
router.get('/inventory/alerts', adminController.getInventoryAlerts);
router.get('/analytics/revenue', adminController.getRevenueAnalytics);
router.get('/analytics/bookings', adminController.getBookingAnalytics);
router.get('/analytics/events', adminController.getEventAnalytics);
router.get('/bookings', adminController.getBookings);
router.get('/customers', adminController.getCustomers);
router.get('/notifications', adminController.getNotifications);
router.patch('/notifications/read', adminController.markNotificationsRead);

module.exports = router;
