const {
  bookTickets,
  getMyBookings,
  cancelBooking,
} = require('../services/bookingService');

const createBooking = async (req, res, next) => {
  try {
    const idempotencyKey = req.get('Idempotency-Key');
    const booking = await bookTickets(
      req.user._id,
      req.params.id,
      req.body.tickets,
      idempotencyKey
    );

    return res.status(201).json({
      success: true,
      message: 'Tickets booked successfully',
      booking,
    });
  } catch (error) {
    return next(error);
  }
};

const getBookings = async (req, res, next) => {
  try {
    const bookings = await getMyBookings(req.user._id);

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    return next(error);
  }
};

const cancel = async (req, res, next) => {
  try {
    const booking = await cancelBooking(req.params.id, req.user._id);

    return res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      booking,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createBooking,
  getBookings,
  cancel,
};
