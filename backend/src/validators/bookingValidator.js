const { z } = require('zod');

const createBookingSchema = z.object({
  tickets: z.preprocess(
    (val) => (typeof val === 'boolean' ? NaN : val),
    z.coerce
      .number({ invalid_type_error: 'Tickets must be a whole number' })
      .int('Tickets must be a whole number')
      .min(1, 'At least 1 ticket is required')
  ),
});

module.exports = {
  createBookingSchema,
};
