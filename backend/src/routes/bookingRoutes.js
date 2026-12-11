const express = require('express');
const {
  getBookings,
  cancel,
} = require('../controllers/bookingController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/me', protect, getBookings);
router.post('/:id/cancel', protect, cancel);

module.exports = router;
