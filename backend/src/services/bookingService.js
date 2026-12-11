const Event = require('../models/Event');
const Booking = require('../models/Booking');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const assertValidObjectId = require('../utils/validateObjectId');
const { runInOptionalTransaction } = require('../utils/transactionHelper');
const { generateTicketQr } = require('../utils/ticketQr');
const emailService = require('../services/emailService');
const whatsappService = require('../services/whatsappService');

const reserveSeatsAtomically = async (eventId, tickets, now, session) => {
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
    { $inc: { availableSeats: -tickets } },
    { new: true, session }
  );

  if (!updatedEvent) {
    throw new AppError('Not enough seats available', 400);
  }

  return updatedEvent;
};

const dispatchBookingNotifications = async ({
  booking,
  event,
  user,
  qrCodeBuffer,
}) => {
  if (!user) {
    return {
      email: { sent: false, status: 'skipped_no_user' },
      whatsapp: { sent: false, status: 'skipped_no_user' },
    };
  }

  const [emailResult, whatsappResult] = await Promise.allSettled([
    emailService.sendBookingTicketEmail({
      toEmail: user.email,
      name: user.name,
      booking,
      event,
      qrCodeBuffer,
    }),
    whatsappService.sendWhatsAppTicket({
      toNumber: user.whatsappNumber,
      name: user.name,
      booking,
      event,
      qrCodeBuffer,
    }),
  ]);

  return {
    email:
      emailResult.status === 'fulfilled'
        ? {
            sent: true,
            previewUrl: emailResult.value?.previewUrl || undefined,
          }
        : { sent: false, status: 'failed' },
    whatsapp:
      whatsappResult.status === 'fulfilled'
        ? whatsappResult.value
        : { sent: false, status: 'failed' },
  };
};

const bookTickets = async (userId, eventId, tickets) => {
  assertValidObjectId(eventId, 'event ID');

  const { createdBooking, reservedEvent } = await runInOptionalTransaction(
    async (session) => {
      const now = new Date();
      const updatedEvent = await reserveSeatsAtomically(
        eventId,
        tickets,
        now,
        session
      );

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
        return { createdBooking: booking, reservedEvent: updatedEvent };
      } catch (error) {
        if (!session) {
          await Event.updateOne(
            { _id: eventId },
            { $inc: { availableSeats: tickets } }
          );
        }
        throw error;
      }
    }
  );

  const user = await User.findById(userId).select('name email whatsappNumber');
  const { qrCodeDataUrl, qrCodeBuffer } = await generateTicketQr({
    bookingId: createdBooking._id,
    eventCode: reservedEvent.eventCode,
    eventName: reservedEvent.name,
    tickets: createdBooking.tickets,
    totalPrice: createdBooking.totalPrice,
    holderEmail: user?.email,
  });

  const bookingWithQr = await Booking.findByIdAndUpdate(
    createdBooking._id,
    { $set: { qrCodeDataUrl } },
    { new: true }
  );

  const notifications = await dispatchBookingNotifications({
    booking: bookingWithQr || createdBooking,
    event: reservedEvent,
    user,
    qrCodeBuffer,
  });

  const finalBooking = (bookingWithQr || createdBooking).toObject();
  finalBooking.notifications = notifications;
  return finalBooking;
};

const getMyBookings = async (userId) => {
  return Booking.find({ user: userId })
    .populate('event', 'eventCode name venue category dateTime ticketPrice')
    .sort({ bookedAt: -1 });
};

const cancelBooking = async (bookingId, userId) => {
  assertValidObjectId(bookingId, 'booking ID');

  return runInOptionalTransaction(async (session) => {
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
      { _id: bookingId, user: userId, status: 'confirmed' },
      { $set: { status: 'cancelled' } },
      { new: true, session }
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
  });
};

module.exports = {
  bookTickets,
  getMyBookings,
  cancelBooking,
};
