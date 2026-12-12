const Event = require('../models/Event');
const Booking = require('../models/Booking');
const User = require('../models/User');
const InventoryLog = require('../models/InventoryLog');
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const cache = require('../utils/cache');

const RANGE_DAYS = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

const resolveDateRange = ({ range = 'all', startDate, endDate } = {}) => {
  const now = new Date();
  const normalizedRange = String(range || 'all').toLowerCase();

  if (startDate || endDate || normalizedRange === 'custom') {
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

    return { start, end, range: 'custom' };
  }

  if (normalizedRange === 'today') {
    const start = new Date(now);
    start.setUTCHours(0, 0, 0, 0);
    return { start, end: now, range: 'today' };
  }

  if (normalizedRange === 'year') {
    const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0, 0));
    return { start, end: now, range: 'year' };
  }

  if (RANGE_DAYS[normalizedRange]) {
    const start = new Date(
      now.getTime() - RANGE_DAYS[normalizedRange] * 24 * 60 * 60 * 1000
    );
    return { start, end: now, range: normalizedRange };
  }

  if (normalizedRange !== 'all') {
    throw new AppError('Invalid date range preset', 400);
  }

  return { start: null, end: null, range: 'all' };
};

const buildBookedAtMatch = ({ start, end }) => {
  if (!start && !end) return {};
  const bookedAt = {};
  if (start) bookedAt.$gte = start;
  if (end) bookedAt.$lte = end;
  return { bookedAt };
};

const paginateItems = (items, page = 1, limit = 15) => {
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 15));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeLimit));
  const safePage = Math.min(totalPages, Math.max(1, Number(page) || 1));
  const startIndex = (safePage - 1) * safeLimit;

  return {
    rows: items.slice(startIndex, startIndex + safeLimit),
    pagination: {
      page: safePage,
      limit: safeLimit,
      totalItems,
      totalPages,
    },
  };
};

const getLowStockThreshold = (capacity) =>
  Math.max(10, Math.floor(capacity * 0.1));

const getBookingStatsByEvent = async (matchFilter = {}) => {
  const rows = await Booking.aggregate([
    ...(Object.keys(matchFilter).length > 0 ? [{ $match: matchFilter }] : []),
    {
      $group: {
        _id: { event: '$event', status: '$status' },
        tickets: { $sum: '$tickets' },
        revenue: { $sum: '$totalPrice' },
        bookings: { $sum: 1 },
      },
    },
  ]);

  const map = new Map();
  for (const row of rows) {
    const key = row._id.event.toString();
    if (!map.has(key)) {
      map.set(key, {
        soldTickets: 0,
        revenue: 0,
        confirmedBookings: 0,
        cancelledTickets: 0,
        cancelledBookings: 0,
      });
    }
    const target = map.get(key);
    if (row._id.status === 'confirmed') {
      target.soldTickets += row.tickets;
      target.revenue += row.revenue;
      target.confirmedBookings += row.bookings;
    } else if (row._id.status === 'cancelled') {
      target.cancelledTickets += row.tickets;
      target.cancelledBookings += row.bookings;
    }
  }
  return map;
};

const buildInventoryDataset = async () => {
  const [events, statsMap] = await Promise.all([
    Event.find({}).sort({ dateTime: 1 }).lean(),
    getBookingStatsByEvent(),
  ]);

  return events.map((evt) => {
    const stats = statsMap.get(evt._id.toString()) || {
      soldTickets: 0,
      revenue: 0,
      confirmedBookings: 0,
      cancelledTickets: 0,
      cancelledBookings: 0,
    };

    const availableSeats = Number(evt.availableSeats || 0);
    const soldTickets = stats.soldTickets;
    const capacity = availableSeats + soldTickets;
    const lowStockThreshold = getLowStockThreshold(capacity);

    let status = 'available';
    if (availableSeats === 0) {
      status = 'sold_out';
    } else if (availableSeats <= lowStockThreshold) {
      status = 'low_stock';
    }

    return {
      _id: evt._id,
      eventCode: evt.eventCode,
      name: evt.name,
      venue: evt.venue,
      category: evt.category,
      dateTime: evt.dateTime,
      ticketPrice: evt.ticketPrice,
      imageUrl: evt.imageUrl,
      availableSeats,
      soldTickets,
      cancelledTickets: stats.cancelledTickets,
      confirmedRevenue: stats.revenue,
      capacity,
      utilizationRate:
        capacity > 0 ? Math.round((soldTickets / capacity) * 100) : 0,
      lowStockThreshold,
      status,
    };
  });
};

const aggregateDailyBookings = async (matchFilter = {}) => {
  const rows = await Booking.aggregate([
    ...(Object.keys(matchFilter).length > 0 ? [{ $match: matchFilter }] : []),
    {
      $group: {
        _id: {
          date: { $dateToString: { format: '%Y-%m-%d', date: '$bookedAt' } },
          status: '$status',
        },
        tickets: { $sum: '$tickets' },
        revenue: { $sum: '$totalPrice' },
        bookings: { $sum: 1 },
      },
    },
    { $sort: { '_id.date': 1 } },
  ]);

  const byDate = new Map();
  for (const row of rows) {
    const dateKey = row._id.date;
    if (!byDate.has(dateKey)) {
      byDate.set(dateKey, {
        date: dateKey,
        revenue: 0,
        ticketsSold: 0,
        confirmedBookings: 0,
        cancelledBookings: 0,
      });
    }
    const entry = byDate.get(dateKey);
    if (row._id.status === 'confirmed') {
      entry.revenue += row.revenue;
      entry.ticketsSold += row.tickets;
      entry.confirmedBookings += row.bookings;
    } else {
      entry.cancelledBookings += row.bookings;
    }
  }

  return Array.from(byDate.values());
};

const summarizeBookingCollection = (bookings) => {
  let totalRevenue = 0;
  let ticketsSold = 0;
  let confirmedBookings = 0;
  let cancelledBookings = 0;
  let cancelledTickets = 0;

  for (const booking of bookings) {
    if (booking.status === 'confirmed') {
      totalRevenue += Number(booking.totalPrice || 0);
      ticketsSold += Number(booking.tickets || 0);
      confirmedBookings += 1;
    } else if (booking.status === 'cancelled') {
      cancelledBookings += 1;
      cancelledTickets += Number(booking.tickets || 0);
    }
  }

  const totalBookings = confirmedBookings + cancelledBookings;
  const cancellationRate =
    totalBookings > 0
      ? Number(((cancelledBookings / totalBookings) * 100).toFixed(1))
      : 0;
  const avgOrderValue =
    confirmedBookings > 0 ? Math.round(totalRevenue / confirmedBookings) : 0;

  return {
    totalRevenue,
    ticketsSold,
    confirmedBookings,
    cancelledBookings,
    cancelledTickets,
    totalBookings,
    cancellationRate,
    avgOrderValue,
  };
};

const getDashboardOverview = async (dateParams = {}) => {
  const resolved = resolveDateRange(dateParams);
  const canUseCache = !dateParams.startDate && !dateParams.endDate;
  const cacheKey = `admin:dashboard:${resolved.range}`;

  if (canUseCache) {
    const cached = await cache.get(cacheKey);
    if (cached !== null) {
      return cached;
    }
  }

  const matchFilter = buildBookedAtMatch(resolved);
  const now = new Date();

  const [inventoryItems, scopedBookings, recentBookings, dailyTrend] =
    await Promise.all([
      buildInventoryDataset(),
      Booking.find(matchFilter)
        .populate('event', 'eventCode name category venue dateTime')
        .lean(),
      Booking.find({})
        .populate('user', 'name email')
        .populate('event', 'eventCode name category venue dateTime')
        .sort({ bookedAt: -1 })
        .limit(6)
        .lean(),
      aggregateDailyBookings(matchFilter),
    ]);

  const bookingSummary = summarizeBookingCollection(scopedBookings);
  const upcomingEvents = inventoryItems.filter(
    (item) => new Date(item.dateTime) > now
  ).length;
  const availableSeats = inventoryItems.reduce(
    (sum, item) => sum + item.availableSeats,
    0
  );
  const totalCapacity = inventoryItems.reduce(
    (sum, item) => sum + item.capacity,
    0
  );
  const lowStockCount = inventoryItems.filter(
    (item) => item.status === 'low_stock'
  ).length;
  const soldOutCount = inventoryItems.filter(
    (item) => item.status === 'sold_out'
  ).length;

  const categoryMap = new Map();
  for (const booking of scopedBookings) {
    if (booking.status !== 'confirmed') continue;
    const cat = booking.event?.category || 'Other';
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, {
        category: cat,
        revenue: 0,
        tickets: 0,
        bookings: 0,
      });
    }
    const row = categoryMap.get(cat);
    row.revenue += Number(booking.totalPrice || 0);
    row.tickets += Number(booking.tickets || 0);
    row.bookings += 1;
  }

  const topEvents = [...inventoryItems]
    .sort(
      (a, b) =>
        b.confirmedRevenue - a.confirmedRevenue || b.soldTickets - a.soldTickets
    )
    .slice(0, 5);

  const payload = {
    range: resolved.range,
    kpis: {
      totalEvents: inventoryItems.length,
      upcomingEvents,
      availableSeats,
      totalCapacity,
      lowStockCount,
      soldOutCount,
      ...bookingSummary,
    },
    revenueTrend: dailyTrend,
    categoryBreakdown: Array.from(categoryMap.values()).sort(
      (a, b) => b.revenue - a.revenue
    ),
    topEvents,
    recentBookings,
  };

  if (canUseCache) {
    await cache.set(cacheKey, payload, 30);
  }

  return payload;
};

const getInventoryReport = async ({
  q = '',
  category = '',
  status = '',
  page = 1,
  limit = 20,
} = {}) => {
  const [allItems, logs] = await Promise.all([
    buildInventoryDataset(),
    InventoryLog.find({})
      .populate('event', 'eventCode name category')
      .populate('admin', 'name email')
      .sort({ createdAt: -1 })
      .limit(25)
      .lean(),
  ]);

  const queryText = String(q || '')
    .trim()
    .toLowerCase();
  const filtered = allItems.filter((item) => {
    if (
      queryText &&
      !item.name.toLowerCase().includes(queryText) &&
      !item.eventCode.toLowerCase().includes(queryText) &&
      !item.venue.toLowerCase().includes(queryText)
    ) {
      return false;
    }
    if (
      category &&
      item.category.toLowerCase() !== String(category).trim().toLowerCase()
    ) {
      return false;
    }
    if (status && item.status !== status) {
      return false;
    }
    return true;
  });

  const { rows, pagination } = paginateItems(filtered, page, limit);

  const summary = {
    totalEvents: allItems.length,
    totalCapacity: allItems.reduce((s, x) => s + x.capacity, 0),
    totalSoldTickets: allItems.reduce((s, x) => s + x.soldTickets, 0),
    totalAvailableSeats: allItems.reduce((s, x) => s + x.availableSeats, 0),
    lowStockCount: allItems.filter((x) => x.status === 'low_stock').length,
    soldOutCount: allItems.filter((x) => x.status === 'sold_out').length,
  };

  return {
    summary,
    items: rows,
    pagination,
    logs,
  };
};

const getInventoryAlerts = async () => {
  const allItems = await buildInventoryDataset();
  const lowStockEvents = allItems.filter((item) => item.status === 'low_stock');
  const soldOutEvents = allItems.filter((item) => item.status === 'sold_out');

  return {
    counts: {
      lowStock: lowStockEvents.length,
      soldOut: soldOutEvents.length,
      totalAlerts: lowStockEvents.length + soldOutEvents.length,
    },
    lowStockEvents,
    soldOutEvents,
  };
};

const getRevenueAnalytics = async (dateParams = {}) => {
  const resolved = resolveDateRange(dateParams);
  const matchFilter = buildBookedAtMatch(resolved);

  const [bookings, dailyTrend] = await Promise.all([
    Booking.find(matchFilter)
      .populate('event', 'category name eventCode')
      .lean(),
    aggregateDailyBookings(matchFilter),
  ]);

  const summary = summarizeBookingCollection(bookings);
  const categoryMap = new Map();

  for (const booking of bookings) {
    if (booking.status !== 'confirmed') continue;
    const category = booking.event?.category || 'Other';
    if (!categoryMap.has(category)) {
      categoryMap.set(category, {
        category,
        revenue: 0,
        ticketsSold: 0,
        bookings: 0,
      });
    }
    const bucket = categoryMap.get(category);
    bucket.revenue += Number(booking.totalPrice || 0);
    bucket.ticketsSold += Number(booking.tickets || 0);
    bucket.bookings += 1;
  }

  return {
    range: resolved.range,
    summary,
    dailyTrend,
    categorySales: Array.from(categoryMap.values()).sort(
      (a, b) => b.revenue - a.revenue
    ),
  };
};

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const getTimeSlotLabel = (dateValue) => {
  const hour = new Date(dateValue).getUTCHours();
  if (hour >= 5 && hour < 12) return 'Morning (05–12h)';
  if (hour >= 12 && hour < 17) return 'Afternoon (12–17h)';
  if (hour >= 17 && hour < 21) return 'Evening (17–21h)';
  return 'Night (21–05h)';
};

const getBookingAnalytics = async (dateParams = {}) => {
  const resolved = resolveDateRange(dateParams);
  const matchFilter = buildBookedAtMatch(resolved);

  const [bookings, dailyTrend] = await Promise.all([
    Booking.find(matchFilter)
      .populate('event', 'name venue category dateTime')
      .lean(),
    aggregateDailyBookings(matchFilter),
  ]);

  const summary = summarizeBookingCollection(bookings);
  const dayBuckets = DAY_NAMES.map((day) => ({
    day,
    bookings: 0,
    tickets: 0,
    revenue: 0,
  }));
  const slotMap = new Map();
  const venueMap = new Map();

  for (const booking of bookings) {
    if (booking.status !== 'confirmed') continue;

    const bookedDate = new Date(booking.bookedAt || booking.createdAt);
    const dayBucket = dayBuckets[bookedDate.getUTCDay()];
    dayBucket.bookings += 1;
    dayBucket.tickets += Number(booking.tickets || 0);
    dayBucket.revenue += Number(booking.totalPrice || 0);

    if (booking.event?.dateTime) {
      const slot = getTimeSlotLabel(booking.event.dateTime);
      if (!slotMap.has(slot)) {
        slotMap.set(slot, { slot, tickets: 0, revenue: 0, bookings: 0 });
      }
      const slotRow = slotMap.get(slot);
      slotRow.tickets += Number(booking.tickets || 0);
      slotRow.revenue += Number(booking.totalPrice || 0);
      slotRow.bookings += 1;
    }

    const venue = booking.event?.venue || 'Unknown Venue';
    const city = venue.split(' ')[0];
    if (!venueMap.has(venue)) {
      venueMap.set(venue, {
        venue,
        city,
        ticketsSold: 0,
        revenue: 0,
        bookings: 0,
      });
    }
    const venueRow = venueMap.get(venue);
    venueRow.ticketsSold += Number(booking.tickets || 0);
    venueRow.revenue += Number(booking.totalPrice || 0);
    venueRow.bookings += 1;
  }

  return {
    range: resolved.range,
    summary,
    statusBreakdown: [
      {
        status: 'confirmed',
        count: summary.confirmedBookings,
        tickets: summary.ticketsSold,
      },
      {
        status: 'cancelled',
        count: summary.cancelledBookings,
        tickets: summary.cancelledTickets,
      },
    ],
    dailyTrend,
    dayOfWeekDistribution: dayBuckets,
    timeOfDayDistribution: Array.from(slotMap.values()),
    geoVenuePerformance: Array.from(venueMap.values()).sort(
      (a, b) => b.revenue - a.revenue
    ),
  };
};

const getEventPerformanceAnalytics = async (dateParams = {}) => {
  const resolved = resolveDateRange(dateParams);
  const matchFilter = buildBookedAtMatch(resolved);
  const [events, statsMap] = await Promise.all([
    Event.find({}).sort({ dateTime: 1 }).lean(),
    getBookingStatsByEvent(matchFilter),
  ]);

  const spanDays =
    resolved.start && resolved.end
      ? Math.max(
          1,
          Math.ceil((resolved.end - resolved.start) / (24 * 60 * 60 * 1000))
        )
      : 30;

  const performanceRows = events.map((evt) => {
    const stats = statsMap.get(evt._id.toString()) || {
      soldTickets: 0,
      revenue: 0,
      confirmedBookings: 0,
      cancelledTickets: 0,
      cancelledBookings: 0,
    };

    const availableSeats = Number(evt.availableSeats || 0);
    const soldTickets = stats.soldTickets;
    const capacity = availableSeats + soldTickets;
    const dailyVelocity = Number((soldTickets / spanDays).toFixed(2));
    const estimatedDaysToSellOut =
      availableSeats === 0
        ? 0
        : dailyVelocity > 0
          ? Math.ceil(availableSeats / dailyVelocity)
          : null;

    let demandTier = 'Low';
    if (dailyVelocity >= 2 || availableSeats === 0) {
      demandTier = 'High';
    } else if (dailyVelocity >= 0.3 || soldTickets >= 10) {
      demandTier = 'Moderate';
    }

    return {
      _id: evt._id,
      eventCode: evt.eventCode,
      name: evt.name,
      category: evt.category,
      venue: evt.venue,
      dateTime: evt.dateTime,
      soldTickets,
      availableSeats,
      capacity,
      revenue: stats.revenue,
      cancelledTickets: stats.cancelledTickets,
      dailyVelocity,
      estimatedDaysToSellOut,
      demandTier,
      method: 'historical_velocity_baseline',
    };
  });

  const topEvents = [...performanceRows]
    .sort((a, b) => b.revenue - a.revenue || b.soldTickets - a.soldTickets)
    .slice(0, 5);

  const inventoryDistribution = [...performanceRows]
    .sort((a, b) => b.capacity - a.capacity)
    .slice(0, 10)
    .map((item) => ({
      name: item.name.length > 18 ? `${item.name.slice(0, 16)}…` : item.name,
      eventCode: item.eventCode,
      sold: item.soldTickets,
      available: item.availableSeats,
    }));

  const demandForecast = [...performanceRows]
    .sort(
      (a, b) =>
        b.dailyVelocity - a.dailyVelocity || a.availableSeats - b.availableSeats
    )
    .slice(0, 10);

  return {
    range: resolved.range,
    topEvents,
    inventoryDistribution,
    demandForecast,
  };
};

const getAdminBookings = async ({
  q = '',
  status = '',
  range = 'all',
  startDate,
  endDate,
  page = 1,
  limit = 15,
} = {}) => {
  const resolved = resolveDateRange({ range, startDate, endDate });
  const filter = buildBookedAtMatch(resolved);
  if (status && status !== 'all') {
    filter.status = status;
  }

  const allBookings = await Booking.find(filter)
    .populate('user', 'name email whatsappNumber')
    .populate('event', 'eventCode name venue category dateTime ticketPrice')
    .sort({ bookedAt: -1 })
    .lean();

  const search = String(q || '')
    .trim()
    .toLowerCase();
  const filtered = search
    ? allBookings.filter((b) => {
        const idMatch = b._id.toString().toLowerCase().includes(search);
        const evtName = (b.event?.name || '').toLowerCase();
        const evtCode = (b.event?.eventCode || '').toLowerCase();
        const userName = (b.user?.name || '').toLowerCase();
        const userEmail = (b.user?.email || '').toLowerCase();
        return (
          idMatch ||
          evtName.includes(search) ||
          evtCode.includes(search) ||
          userName.includes(search) ||
          userEmail.includes(search)
        );
      })
    : allBookings;

  const summary = summarizeBookingCollection(filtered);
  const { rows, pagination } = paginateItems(filtered, page, limit);

  return {
    summary,
    bookings: rows,
    pagination,
  };
};

const getAdminCustomers = async ({ q = '', page = 1, limit = 15 } = {}) => {
  const [customers, allBookings] = await Promise.all([
    User.find({ role: 'customer' })
      .select('name email whatsappNumber isEmailVerified createdAt')
      .sort({ createdAt: -1 })
      .lean(),
    Booking.find({})
      .populate('event', 'eventCode name dateTime venue category')
      .sort({ bookedAt: -1 })
      .lean(),
  ]);

  const bookingsByUser = new Map();
  for (const booking of allBookings) {
    const uid = booking.user?.toString();
    if (!uid) continue;
    if (!bookingsByUser.has(uid)) {
      bookingsByUser.set(uid, []);
    }
    bookingsByUser.get(uid).push(booking);
  }

  const enriched = customers.map((customer) => {
    const userBookings = bookingsByUser.get(customer._id.toString()) || [];
    const summary = summarizeBookingCollection(userBookings);
    return {
      _id: customer._id,
      name: customer.name,
      email: customer.email,
      whatsappNumber: customer.whatsappNumber || '',
      isEmailVerified: customer.isEmailVerified,
      createdAt: customer.createdAt,
      totalBookings: summary.totalBookings,
      confirmedBookings: summary.confirmedBookings,
      cancelledBookings: summary.cancelledBookings,
      totalTickets: summary.ticketsSold,
      totalSpent: summary.totalRevenue,
      recentBookings: userBookings.slice(0, 5),
    };
  });

  const search = String(q || '')
    .trim()
    .toLowerCase();
  const filtered = search
    ? enriched.filter(
        (c) =>
          c.name.toLowerCase().includes(search) ||
          c.email.toLowerCase().includes(search)
      )
    : enriched;

  filtered.sort(
    (a, b) => b.totalSpent - a.totalSpent || b.totalBookings - a.totalBookings
  );

  const { rows, pagination } = paginateItems(filtered, page, limit);

  return {
    totalCustomers: filtered.length,
    customers: rows,
    pagination,
  };
};

const getAdminNotifications = async () => {
  const now = new Date();
  const in72Hours = new Date(now.getTime() + 72 * 60 * 60 * 1000);

  const [inventoryItems, recentAlerts, unreadAdminCount] = await Promise.all([
    buildInventoryDataset(),
    Notification.find({
      $or: [
        { audience: 'admin' },
        { type: { $in: ['BOOKING_CONFIRMED', 'BOOKING_CANCELLED'] } },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(35)
      .lean(),
    Notification.countDocuments({ audience: 'admin', isRead: false }),
  ]);

  const operationalAlerts = [];

  for (const item of inventoryItems) {
    if (item.status === 'sold_out') {
      operationalAlerts.push({
        id: `soldout-${item._id}`,
        type: 'SOLD_OUT',
        severity: 'critical',
        title: `Sold Out: ${item.name}`,
        message: `${item.name} (#${item.eventCode}) has 0 available seats.`,
        eventId: item._id,
        dateTime: item.dateTime,
      });
    } else if (item.status === 'low_stock') {
      operationalAlerts.push({
        id: `lowstock-${item._id}`,
        type: 'LOW_STOCK',
        severity: 'warning',
        title: `Low Stock: ${item.name}`,
        message: `Only ${item.availableSeats} of ${item.capacity} seats left (threshold ${item.lowStockThreshold}).`,
        eventId: item._id,
        dateTime: item.dateTime,
      });
    }

    const evtDate = new Date(item.dateTime);
    if (evtDate > now && evtDate <= in72Hours) {
      operationalAlerts.push({
        id: `soon-${item._id}`,
        type: 'EVENT_SOON',
        severity: 'info',
        title: `Upcoming Within 72h: ${item.name}`,
        message: `Starts soon at ${item.venue} (${item.availableSeats} seats left).`,
        eventId: item._id,
        dateTime: item.dateTime,
      });
    }
  }

  return {
    unreadCount: unreadAdminCount,
    operationalAlerts,
    activityNotifications: recentAlerts,
  };
};

const markAdminNotificationsRead = async () => {
  await Notification.updateMany(
    { audience: 'admin', isRead: false },
    { $set: { isRead: true } }
  );
};

module.exports = {
  getDashboardOverview,
  getInventoryReport,
  getInventoryAlerts,
  getRevenueAnalytics,
  getBookingAnalytics,
  getEventPerformanceAnalytics,
  getAdminBookings,
  getAdminCustomers,
  getAdminNotifications,
  markAdminNotificationsRead,
};
