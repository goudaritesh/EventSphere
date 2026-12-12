const { buildSeedEvents } = require('../../src/utils/seedEvents');

describe('seedEvents generator', () => {
  it('generates at least 100 valid, unique upcoming events', () => {
    const now = Date.now();
    const events = buildSeedEvents(120, now);

    expect(events.length).toBeGreaterThanOrEqual(100);

    const codes = new Set(events.map((e) => e.eventCode));
    expect(codes.size).toBe(events.length);

    for (const event of events) {
      expect(event.dateTime.getTime()).toBeGreaterThan(now);
      expect(event.ticketPrice).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(event.availableSeats)).toBe(true);
      expect(event.availableSeats).toBeGreaterThanOrEqual(0);
      expect(event.imageUrl).toMatch(/^\/images\/events\/.+\.webp$/);
    }
  });
});
