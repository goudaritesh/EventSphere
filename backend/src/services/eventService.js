const mongoose = require('mongoose');
const Event = require('../models/Event');
const AppError = require('../utils/AppError');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createEvent = async (data) => {
  try {
    return await Event.create({
      ...data,
      eventCode: data.eventCode.toUpperCase().trim(),
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Event code already exists', 409);
    }
    throw error;
  }
};

const getUpcomingEvents = async () => {
  return Event.find({
    dateTime: { $gt: new Date() },
  }).sort({ dateTime: 1 });
};

const getEventById = async (eventId) => {
  if (!mongoose.isValidObjectId(eventId)) {
    throw new AppError('Invalid event ID', 400);
  }

  const event = await Event.findById(eventId);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  return event;
};

const searchEvents = async (filters) => {
  const now = new Date();
  const query = {
    dateTime: { $gt: now },
  };

  if (filters.name) {
    query.name = { $regex: escapeRegex(filters.name.trim()), $options: 'i' };
  }

  if (filters.venue) {
    query.venue = { $regex: escapeRegex(filters.venue.trim()), $options: 'i' };
  }

  if (filters.category) {
    query.category = {
      $regex: `^${escapeRegex(filters.category.trim())}$`,
      $options: 'i',
    };
  }

  if (filters.startDate || filters.endDate) {
    let start = null;
    let end = null;

    if (filters.startDate) {
      start = new Date(filters.startDate);
      if (Number.isNaN(start.getTime())) {
        throw new AppError('Invalid startDate parameter', 400);
      }
      start.setUTCHours(0, 0, 0, 0);
    }

    if (filters.endDate) {
      end = new Date(filters.endDate);
      if (Number.isNaN(end.getTime())) {
        throw new AppError('Invalid endDate parameter', 400);
      }
      end.setUTCHours(23, 59, 59, 999);
    }

    if (start && end && start > end) {
      throw new AppError('startDate cannot be after endDate', 400);
    }

    if (start && start > now) {
      query.dateTime = { $gte: start };
    }
    if (end) {
      query.dateTime.$lte = end;
    }
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const priceQuery = {};

    if (filters.minPrice !== undefined && filters.minPrice !== '') {
      const min = Number(filters.minPrice);
      if (!Number.isFinite(min) || min < 0) {
        throw new AppError('Invalid minPrice parameter', 400);
      }
      priceQuery.$gte = min;
    }

    if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
      const max = Number(filters.maxPrice);
      if (!Number.isFinite(max) || max < 0) {
        throw new AppError('Invalid maxPrice parameter', 400);
      }
      priceQuery.$lte = max;
    }

    if (
      priceQuery.$gte !== undefined &&
      priceQuery.$lte !== undefined &&
      priceQuery.$gte > priceQuery.$lte
    ) {
      throw new AppError('minPrice cannot be greater than maxPrice', 400);
    }

    if (Object.keys(priceQuery).length > 0) {
      query.ticketPrice = priceQuery;
    }
  }

  return Event.find(query).sort({ dateTime: 1 });
};

const updateEvent = async (eventId, data) => {
  if (!mongoose.isValidObjectId(eventId)) {
    throw new AppError('Invalid event ID', 400);
  }

  try {
    const updateData = { ...data };
    if (updateData.eventCode) {
      updateData.eventCode = updateData.eventCode.toUpperCase().trim();
    }

    const event = await Event.findByIdAndUpdate(eventId, updateData, {
      new: true,
      runValidators: true,
    });

    if (!event) {
      throw new AppError('Event not found', 404);
    }

    return event;
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Event code already exists', 409);
    }
    throw error;
  }
};

const deleteEvent = async (eventId) => {
  if (!mongoose.isValidObjectId(eventId)) {
    throw new AppError('Invalid event ID', 400);
  }

  const event = await Event.findByIdAndDelete(eventId);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  return event;
};

const addEventSeats = async (eventId, seats) => {
  if (!mongoose.isValidObjectId(eventId)) {
    throw new AppError('Invalid event ID', 400);
  }

  const event = await Event.findByIdAndUpdate(
    eventId,
    { $inc: { availableSeats: seats } },
    { new: true, runValidators: true }
  );

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  return event;
};

module.exports = {
  createEvent,
  getUpcomingEvents,
  getEventById,
  searchEvents,
  updateEvent,
  deleteEvent,
  addEventSeats,
};
