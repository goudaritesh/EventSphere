const express = require('express');
const {
  create,
  getAll,
  getOne,
  search,
  update,
  remove,
  addSeats,
} = require('../controllers/eventController');
const { createBooking } = require('../controllers/bookingController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const {
  createEventSchema,
  updateEventSchema,
  addSeatsSchema,
} = require('../validators/eventValidator');
const { createBookingSchema } = require('../validators/bookingValidator');

const router = express.Router();

// Public routes (declare /search before /:id to avoid route parameter collision)
router.get('/', getAll);
router.get('/search', search);
router.get('/:id', getOne);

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
  validate(createBookingSchema),
  createBooking
);

module.exports = router;
