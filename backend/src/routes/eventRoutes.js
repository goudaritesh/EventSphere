const express = require('express');
const {
  create,
  getAll,
  getOne,
  search,
  suggestions,
  update,
  remove,
  addSeats,
} = require('../controllers/eventController');
const { createBooking } = require('../controllers/bookingController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { bookingLimiter } = require('../middleware/rateLimitMiddleware');
const validate = require('../middleware/validate');
const {
  createEventSchema,
  updateEventSchema,
  addSeatsSchema,
} = require('../validators/eventValidator');
const { createBookingSchema } = require('../validators/bookingValidator');

const router = express.Router();

// Protected read routes (declare /search before /:id to avoid route parameter collision)
router.get('/', protect, getAll);
router.get('/search', protect, search);
router.get('/suggestions', protect, suggestions);
router.get('/:id', protect, getOne);

// Admin-only routes
router.post(
  '/',
  protect,
  authorizeRoles('admin'),
  validate(createEventSchema),
  create
);

router.put(
  '/:id',
  protect,
  authorizeRoles('admin'),
  validate(updateEventSchema),
  update
);

router.delete('/:id', protect, authorizeRoles('admin'), remove);

router.post(
  '/:id/add-seats',
  protect,
  authorizeRoles('admin'),
  validate(addSeatsSchema),
  addSeats
);

// Authenticated customer booking route
router.post(
  '/:id/book',
  protect,
  bookingLimiter,
  validate(createBookingSchema),
  createBooking
);

module.exports = router;
