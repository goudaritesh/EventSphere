const { z } = require('zod');

const futureDate = z.coerce
  .date()
  .refine((date) => !Number.isNaN(date.getTime()), 'Invalid date and time')
  .refine(
    (date) => date.getTime() > Date.now(),
    'Event date must be in the future'
  );

const createEventSchema = z.object({
  eventCode: z.string().trim().min(2).max(30),
  name: z.string().trim().min(2).max(150),
  venue: z.string().trim().min(2).max(150),
  category: z.string().trim().min(2).max(80),
  dateTime: futureDate,
  ticketPrice: z.coerce.number().finite().min(0),
  availableSeats: z.coerce.number().int().min(0),
});

const updateEventSchema = createEventSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    'At least one field is required'
  );

const addSeatsSchema = z.object({
  seats: z.coerce.number().int().min(1),
});

module.exports = {
  createEventSchema,
  updateEventSchema,
  addSeatsSchema,
};
