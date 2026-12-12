const Event = require('../models/Event');
const Booking = require('../models/Booking');
const InventoryLog = require('../models/InventoryLog');
const AppError = require('../utils/AppError');
const assertValidObjectId = require('../utils/validateObjectId');
const { resolveEventImageUrl } = require('../utils/eventImages');
const cache = require('../utils/cache');

const invalidateEventAndDashboardCache = async () => {
  await Promise.all([
    cache.delByPrefix('events:'),
    cache.delByPrefix('admin:'),
  ]);
};

const fetchWithCache = async (key, ttlSeconds, fetcher) => {
  const cached = await cache.get(key);
  if (cached !== null) {
    return { data: cached, cacheStatus: 'HIT' };
  }

  const fresh = await fetcher();
  await cache.set(key, fresh, ttlSeconds);
  return { data: fresh, cacheStatus: 'MISS' };
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildDateRangeFilter = (startDate, endDate, now) => {
  const dateFilter = { $gt: now };
  let start = null;
  let end = null;

  if (startDate) {
    start = new Date(startDate);
    if (Number.isNaN(start.getTime())) {
      throw new AppError('Invalid startDate parameter', 400);
    }
    start.setUTCHours(0, 0, 0, 0);
  }

  if (endDate) {
    end = new Date(endDate);
    if (Number.isNaN(end.getTime())) {
      throw new AppError('Invalid endDate parameter', 400);
    }
    end.setUTCHours(23, 59, 59, 999);
  }

  if (start && end && start > end) {
    throw new AppError('startDate cannot be after endDate', 400);
  }

  if (start && start > now) {
    delete dateFilter.$gt;
    dateFilter.$gte = start;
  }
  if (end) {
    dateFilter.$lte = end;
  }

  return dateFilter;
};

const buildPriceRangeFilter = (minPrice, maxPrice) => {
  const priceFilter = {};

  if (minPrice !== undefined && minPrice !== '') {
    const min = Number(minPrice);
    if (!Number.isFinite(min) || min < 0) {
      throw new AppError('Invalid minPrice parameter', 400);
    }
    priceFilter.$gte = min;
  }

  if (maxPrice !== undefined && maxPrice !== '') {
    const max = Number(maxPrice);
    if (!Number.isFinite(max) || max < 0) {
      throw new AppError('Invalid maxPrice parameter', 400);
    }
    priceFilter.$lte = max;
  }

  if (
    priceFilter.$gte !== undefined &&
    priceFilter.$lte !== undefined &&
    priceFilter.$gte > priceFilter.$lte
  ) {
    throw new AppError('minPrice cannot be greater than maxPrice', 400);
  }

  return priceFilter;
};

const buildSearchQuery = (filters) => {
  const now = new Date();
  const query = {
    dateTime: buildDateRangeFilter(filters.startDate, filters.endDate, now),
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

  const priceFilter = buildPriceRangeFilter(filters.minPrice, filters.maxPrice);
  if (Object.keys(priceFilter).length > 0) {
    query.ticketPrice = priceFilter;
  }

  return query;
};

const createEvent = async (data) => {
  try {
    const created = await Event.create({
      ...data,
      eventCode: data.eventCode.toUpperCase().trim(),
      imageUrl: resolveEventImageUrl(data),
    });
    await invalidateEventAndDashboardCache();
    return created;
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Event code already exists', 409);
    }
    throw error;
  }
};

const SORT_OPTIONS = {
  date_asc: { dateTime: 1 },
  price_asc: { ticketPrice: 1, dateTime: 1 },
  price_desc: { ticketPrice: -1, dateTime: 1 },
  seats_desc: { availableSeats: -1, dateTime: 1 },
};

const parsePaginationOptions = (query = {}) => {
  const hasPagination = query.page !== undefined || query.limit !== undefined;
  const rawSort = String(query.sort || 'date_asc').trim();
  const sortKey = Object.prototype.hasOwnProperty.call(SORT_OPTIONS, rawSort)
    ? rawSort
    : 'date_asc';

  if (!hasPagination) {
    return { paginated: false, page: 1, limit: null, sortKey };
  }

  const parsedPage = Number.parseInt(query.page, 10);
  const parsedLimit = Number.parseInt(query.limit, 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const limit =
    Number.isFinite(parsedLimit) && parsedLimit >= 1
      ? Math.min(100, parsedLimit)
      : 12;

  return { paginated: true, page, limit, sortKey };
};

const executeEventQuery = async (query, options = {}) => {
  const { paginated, page, limit, sortKey } = parsePaginationOptions(options);
  const sortSpec = SORT_OPTIONS[sortKey];

  if (!paginated) {
    const events = await Event.find(query).sort(sortSpec).lean();
    return {
      events,
      total: events.length,
      page: 1,
      limit: events.length || 12,
      totalPages: 1,
    };
  }

  const skip = (page - 1) * limit;
  const [events, total] = await Promise.all([
    Event.find(query).sort(sortSpec).skip(skip).limit(limit).lean(),
    Event.countDocuments(query),
  ]);

  return {
    events,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
};

const getUpcomingEvents = async (options = {}) => {
  return executeEventQuery({ dateTime: { $gt: new Date() } }, options);
};

const getCachedUpcomingEvents = (options = {}) => {
  const { paginated, page, limit, sortKey } = parsePaginationOptions(options);
  const cacheKey = paginated
    ? `events:upcoming:p${page}:l${limit}:${sortKey}`
    : `events:upcoming:all:${sortKey}`;

  return fetchWithCache(cacheKey, 60, () => getUpcomingEvents(options));
};

const getEventById = async (eventId) => {
  assertValidObjectId(eventId, 'event ID');

  const event = await Event.findById(eventId).lean();
  if (!event) {
    throw new AppError('Event not found', 404);
  }
  return event;
};

const getCachedEventById = (eventId) => {
  assertValidObjectId(eventId, 'event ID');
  return fetchWithCache(`events:detail:${eventId}`, 60, () =>
    getEventById(eventId)
  );
};

const searchEvents = async (filters) => {
  const query = buildSearchQuery(filters);
  return executeEventQuery(query, filters);
};

const getEventSuggestions = async ({
  q = '',
  field = 'name',
  limit = 8,
} = {}) => {
  const targetField = field === 'venue' ? 'venue' : 'name';
  const trimmed = String(q || '').trim();
  const safeLimit = Math.min(15, Math.max(1, Number(limit) || 8));

  const cacheKey = `events:suggestions:${targetField}:${trimmed.toLowerCase()}:${safeLimit}`;

  return fetchWithCache(cacheKey, 60, async () => {
    const query = { dateTime: { $gt: new Date() } };
    if (trimmed) {
      query[targetField] = {
        $regex: escapeRegex(trimmed),
        $options: 'i',
      };
    }

    const events = await Event.find(query)
      .select('_id name venue category dateTime')
      .sort({ dateTime: 1 })
      .limit(safeLimit * 3)
      .lean();

    const seen = new Set();
    const suggestions = [];

    for (const evt of events) {
      const label = evt[targetField];
      if (!label) continue;
      const dedupeKey = label.toLowerCase();
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      suggestions.push({
        label,
        category: evt.category,
        venue: evt.venue,
        eventId: evt._id,
      });
      if (suggestions.length >= safeLimit) break;
    }

    return suggestions;
  });
};

const updateEvent = async (eventId, data) => {
  assertValidObjectId(eventId, 'event ID');

  try {
    const updateData = { ...data };
    if (updateData.eventCode) {
      updateData.eventCode = updateData.eventCode.toUpperCase().trim();
    }
    if (updateData.imageUrl === '') {
      const existing = await Event.findById(eventId).select('name category');
      if (existing) {
        updateData.imageUrl = resolveEventImageUrl({
          name: updateData.name || existing.name,
          category: updateData.category || existing.category,
        });
      }
    }

    const event = await Event.findByIdAndUpdate(eventId, updateData, {
      new: true,
      runValidators: true,
    });
    if (!event) {
      throw new AppError('Event not found', 404);
    }
    await invalidateEventAndDashboardCache();
    return event;
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Event code already exists', 409);
    }
    throw error;
  }
};

const deleteEvent = async (eventId) => {
  assertValidObjectId(eventId, 'event ID');

  const existingEvent = await Event.findById(eventId);
  if (!existingEvent) {
    throw new AppError('Event not found', 404);
  }

  const hasBookings = await Booking.exists({ event: eventId });
  if (hasBookings) {
    throw new AppError('Cannot delete an event with booking history', 409);
  }

  await Event.findByIdAndDelete(eventId);
  await invalidateEventAndDashboardCache();
  return existingEvent;
};

const addEventSeats = async (eventId, seats, adminId) => {
  assertValidObjectId(eventId, 'event ID');

  const event = await Event.findByIdAndUpdate(
    eventId,
    { $inc: { availableSeats: seats } },
    { new: true, runValidators: true }
  );
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  if (adminId) {
    const newAvailableSeats = event.availableSeats;
    const previousAvailableSeats = Math.max(0, newAvailableSeats - seats);
    await InventoryLog.create({
      event: event._id,
      admin: adminId,
      action: 'ADD_SEATS',
      quantity: seats,
      previousAvailableSeats,
      newAvailableSeats,
      note: `Replenished ${seats} seat(s) by admin`,
    });
  }

  await invalidateEventAndDashboardCache();
  return event;
};

module.exports = {
  createEvent,
  getUpcomingEvents,
  getCachedUpcomingEvents,
  getEventById,
  getCachedEventById,
  searchEvents,
  getEventSuggestions,
  updateEvent,
  deleteEvent,
  addEventSeats,
  invalidateEventAndDashboardCache,
};
