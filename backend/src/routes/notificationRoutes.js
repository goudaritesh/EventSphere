const express = require('express');
const {
  getMyNotifications,
  markNotificationsRead,
} = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/me', protect, getMyNotifications);
router.patch('/me/read', protect, markNotificationsRead);

module.exports = router;
