const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const assertValidObjectId = require('../utils/validateObjectId');

let replicaSetSupportPromise = null;

const isReplicaSetConnected = async () => {
  if (!replicaSetSupportPromise) {
    replicaSetSupportPromise = mongoose.connection.db
      .admin()
      .command({ hello: 1 })
      .then((info) => Boolean(info && info.setName))
      .catch(() => false);
  }
  return replicaSetSupportPromise;
};

const bookTickets = async (userId, eventId, tickets) => {
  assertValidObjectId(eventId, 'event ID');

  const executeBooking = async (session = null) => {
    const now = new Date();
    const existingEvent = await Event.findById(eventId).session(session);

    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }

    if (existingEvent.dateTime <= now) {
      throw new AppError('Cannot book a past or started event', 400);
    }

    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        dateTime: { $gt: now },
        availableSeats: { $gte: tickets },
      },
      {
        $inc: { availableSeats: -tickets },
      },
      {
        new: true,
        session,
      }
    );

    if (!updatedEvent) {
      throw new AppError('Not enough seats available', 400);
    }

    const ticketPriceAtBooking = updatedEvent.ticketPrice;
    const totalPrice = ticketPriceAtBooking * tickets;

    try {
      const [booking] = await Booking.create(
        [
          {
            user: userId,
            event: eventId,
            tickets,
            ticketPriceAtBooking,
            totalPrice,
            status: 'confirmed',
          },
        ],
        session ? { session } : {}
      );
      return booking;
    } catch (error) {
      if (!session) {
        await Event.updateOne(
          { _id: eventId },
          { $inc: { availableSeats: tickets } }
        );
      }
      throw error;
    }
  };

  if (await isReplicaSetConnected()) {
    const session = await mongoose.startSession();
    try {
      let createdBooking;
      await session.withTransaction(async () => {
        createdBooking = await executeBooking(session);
      });
      return createdBooking;
    } finally {
      await session.endSession();
    }
  }

  return executeBooking(null);
};

const getMyBookings = async (userId) => {
  return Booking.find({ user: userId })
    .populate('event', 'eventCode name venue category dateTime ticketPrice')
    .sort({ bookedAt: -1 });
};

const cancelBooking = async (bookingId, userId) => {
  assertValidObjectId(bookingId, 'booking ID');

  const executeCancellation = async (session = null) => {
    const booking = await Booking.findById(bookingId).session(session);

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    if (booking.user.toString() !== userId.toString()) {
      throw new AppError("You cannot cancel another user's booking", 403);
    }

    if (booking.status === 'cancelled') {
      throw new AppError('Booking has already been cancelled', 400);
    }

    const event = await Event.findById(booking.event).session(session);
    if (!event) {
      throw new AppError('Associated event not found', 404);
    }

    if (event.dateTime <= new Date()) {
      throw new AppError('Cannot cancel after the event has started', 400);
    }

    const updatedBooking = await Booking.findOneAndUpdate(
      {
        _id: bookingId,
        user: userId,
        status: 'confirmed',
      },
      {
        $set: { status: 'cancelled' },
      },
      {
        new: true,
        session,
      }
    );

    if (!updatedBooking) {
      throw new AppError('Booking has already been cancelled', 400);
    }

    try {
      await Event.updateOne(
        { _id: event._id },
        { $inc: { availableSeats: booking.tickets } },
        session ? { session } : {}
      );
    } catch (error) {
      if (!session) {
        await Booking.updateOne(
          { _id: bookingId },
          { $set: { status: 'confirmed' } }
        );
      }
      throw error;
    }

    return updatedBooking;
  };

  if (await isReplicaSetConnected()) {
    const session = await mongoose.startSession();
    try {
      let cancelledBooking;
      await session.withTransaction(async () => {
        cancelledBooking = await executeCancellation(session);
      });
      return cancelledBooking;
    } finally {
      await session.endSession();
    }
  }

  return executeCancellation(null);
};

module.exports = {
  bookTickets,
  getMyBookings,
  cancelBooking,
};
