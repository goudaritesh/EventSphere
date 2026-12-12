const {
  createEvent,
  getCachedUpcomingEvents,
  getCachedEventById,
  searchEvents,
  getEventSuggestions,
  updateEvent,
  deleteEvent,
  addEventSeats,
} = require('../services/eventService');

const create = async (req, res, next) => {
  try {
    const event = await createEvent(req.body);
    return res.status(201).json({
      success: true,
      message: 'Event created successfully',
      event,
    });
  } catch (error) {
    return next(error);
  }
};

const getAll = async (req, res, next) => {
  try {
    const { data, cacheStatus } = await getCachedUpcomingEvents(req.query);
    res.setHeader('X-Cache', cacheStatus);
    return res.status(200).json({
      success: true,
      count: data.events.length,
      total: data.total,
      page: data.page,
      limit: data.limit,
      totalPages: data.totalPages,
      events: data.events,
    });
  } catch (error) {
    return next(error);
  }
};

const getOne = async (req, res, next) => {
  try {
    const { data: event, cacheStatus } = await getCachedEventById(
      req.params.id
    );
    res.setHeader('X-Cache', cacheStatus);
    return res.status(200).json({
      success: true,
      event,
    });
  } catch (error) {
    return next(error);
  }
};

const search = async (req, res, next) => {
  try {
    const data = await searchEvents(req.query);
    return res.status(200).json({
      success: true,
      count: data.events.length,
      total: data.total,
      page: data.page,
      limit: data.limit,
      totalPages: data.totalPages,
      events: data.events,
    });
  } catch (error) {
    return next(error);
  }
};

const suggestions = async (req, res, next) => {
  try {
    const { data: items, cacheStatus } = await getEventSuggestions(req.query);
    res.setHeader('X-Cache', cacheStatus);
    return res.status(200).json({
      success: true,
      count: items.length,
      suggestions: items,
    });
  } catch (error) {
    return next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const event = await updateEvent(req.params.id, req.body);
    return res.status(200).json({
      success: true,
      message: 'Event updated successfully',
      event,
    });
  } catch (error) {
    return next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    await deleteEvent(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Event deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
};

const addSeats = async (req, res, next) => {
  try {
    const event = await addEventSeats(
      req.params.id,
      req.body.seats,
      req.user?._id
    );
    return res.status(200).json({
      success: true,
      message: 'Seats added successfully',
      event,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  create,
  getAll,
  getOne,
  search,
  suggestions,
  update,
  remove,
  addSeats,
};
