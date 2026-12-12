const Event = require('../models/Event');
const Booking = require('../models/Booking');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const assertValidObjectId = require('../utils/validateObjectId');
const { runInOptionalTransaction } = require('../utils/transactionHelper');
const { generateTicketQr } = require('../utils/ticketQr');
const emailService = require('../services/emailService');
const whatsappService = require('../services/whatsappService');
const notificationService = require('../services/notificationService');
const {
  invalidateEventAndDashboardCache,
} = require('../services/eventService');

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
      whatsappShareUrl: null,
    };
  }

  const whatsappShareUrl = whatsappService.buildWhatsAppTicketUrl({
    toNumber: user.whatsappNumber,
    name: user.name,
    booking,
    event,
  });

  const tasks = [
    emailService.sendBookingTicketEmail({
      toEmail: user.email,
      name: user.name,
      booking,
      event,
      qrCodeBuffer,
    }),
    notificationService.createNotification({
      userId: user._id,
      type: 'BOOKING_CONFIRMED',
      title: `Booking Confirmed: ${event.name}`,
      message: `${booking.tickets} ticket(s) reserved for ${event.name} (${event.eventCode}). Total: ₹${booking.totalPrice}.`,
      bookingId: booking._id,
      eventId: event._id,
    }),
  ];

  if (event.availableSeats === 0) {
    tasks.push(
      notificationService.createNotification({
        audience: 'admin',
        type: 'SOLD_OUT',
        title: `Event Sold Out: ${event.name}`,
        message: `${event.name} (#${event.eventCode}) now has 0 seats remaining.`,
        eventId: event._id,
        bookingId: booking._id,
      })
    );
  } else if (event.availableSeats <= 10) {
    tasks.push(
      notificationService.createNotification({
        audience: 'admin',
        type: 'LOW_STOCK',
        title: `Low Ticket Stock: ${event.name}`,
        message: `Only ${event.availableSeats} seat(s) left for ${event.name} (#${event.eventCode}).`,
        eventId: event._id,
        bookingId: booking._id,
      })
    );
  }

  const [emailResult] = await Promise.allSettled(tasks);

  return {
    email:
      emailResult.status === 'fulfilled'
        ? {
            sent: true,
            previewUrl: emailResult.value?.previewUrl || undefined,
          }
        : { sent: false, status: 'failed' },
    whatsappShareUrl,
  };
};

const bookTickets = async (userId, eventId, tickets, idempotencyKey = '') => {
  assertValidObjectId(eventId, 'event ID');
  const normalizedIdempotencyKey =
    typeof idempotencyKey === 'string' && idempotencyKey.trim()
      ? idempotencyKey.trim()
      : undefined;

  if (normalizedIdempotencyKey) {
    const existingBooking = await Booking.findOne({
      user: userId,
      idempotencyKey: normalizedIdempotencyKey,
    }).lean();
    if (existingBooking) {
      return existingBooking;
    }
  }

  let createdBooking;
  let reservedEvent;

  try {
    ({ createdBooking, reservedEvent } = await runInOptionalTransaction(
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
          const bookingPayload = {
            user: userId,
            event: eventId,
            tickets,
            ticketPriceAtBooking,
            totalPrice,
            status: 'confirmed',
            ...(normalizedIdempotencyKey
              ? { idempotencyKey: normalizedIdempotencyKey }
              : {}),
          };

          const [booking] = await Booking.create(
            [bookingPayload],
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
    ));
  } catch (error) {
    if (error.code === 11000 && normalizedIdempotencyKey) {
      const existingBooking = await Booking.findOne({
        user: userId,
        idempotencyKey: normalizedIdempotencyKey,
      }).lean();
      if (existingBooking) {
        return existingBooking;
      }
    }
    throw error;
  }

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

  await invalidateEventAndDashboardCache();

  const finalBooking = (bookingWithQr || createdBooking).toObject();
  finalBooking.notifications = notifications;
  return finalBooking;
};

const getMyBookings = async (userId) => {
  return Booking.find({ user: userId })
    .populate(
      'event',
      'eventCode name venue category dateTime ticketPrice imageUrl'
    )
    .sort({ bookedAt: -1 });
};

const cancelBooking = async (bookingId, userId) => {
  assertValidObjectId(bookingId, 'booking ID');

  const { updatedBooking, cancelledEvent } = await runInOptionalTransaction(
    async (session) => {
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

      const cancelledBooking = await Booking.findOneAndUpdate(
        { _id: bookingId, user: userId, status: 'confirmed' },
        { $set: { status: 'cancelled' } },
        { new: true, session }
      );

      if (!cancelledBooking) {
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

      return { updatedBooking: cancelledBooking, cancelledEvent: event };
    }
  );

  const user = await User.findById(userId).select('name email');
  if (user) {
    await Promise.allSettled([
      emailService.sendBookingCancellationEmail({
        toEmail: user.email,
        name: user.name,
        booking: updatedBooking,
        event: cancelledEvent,
      }),
      notificationService.createNotification({
        userId: user._id,
        type: 'BOOKING_CANCELLED',
        title: `Booking Cancelled: ${cancelledEvent.name}`,
        message: `${updatedBooking.tickets} ticket(s) cancelled for ${cancelledEvent.name}. Seats have been restored.`,
        bookingId: updatedBooking._id,
      }),
    ]);
  }

  await invalidateEventAndDashboardCache();

  return updatedBooking;
};

module.exports = {
  bookTickets,
  getMyBookings,
  cancelBooking,
};
