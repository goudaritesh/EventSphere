const { generateTicketQr } = require('../../src/utils/ticketQr');
const {
  buildWhatsAppTicketUrl,
} = require('../../src/services/whatsappService');

describe('ticketQr and free WhatsApp Click-to-Chat unit tests', () => {
  it('generates a PNG data URL and buffer containing booking verification data', async () => {
    const result = await generateTicketQr({
      bookingId: 'b123',
      eventCode: 'EVT100',
      eventName: 'JS Summit',
      tickets: 2,
      totalPrice: 1000,
    });

    expect(result.qrCodeDataUrl).toMatch(/^data:image\/png;base64,/);
    expect(Buffer.isBuffer(result.qrCodeBuffer)).toBe(true);
    expect(result.qrCodeBuffer.length).toBeGreaterThan(0);
  });

  it('builds a wa.me link targeting the registered WhatsApp number', () => {
    const url = buildWhatsAppTicketUrl({
      toNumber: '+91 98765-43210',
      name: 'Ritesh',
      booking: { _id: 'b1', tickets: 2, totalPrice: 1000 },
      event: {
        name: 'JS Conference',
        eventCode: 'EVT1',
        venue: 'Convention Hall',
        dateTime: '2027-05-01T10:00:00.000Z',
      },
    });

    expect(url).toMatch(/^https:\/\/wa\.me\/919876543210\?text=/);
    expect(decodeURIComponent(url)).toContain('JS Conference');
    expect(decodeURIComponent(url)).toContain('EVT1');
  });

  it('builds a generic wa.me share link when no WhatsApp number is provided', () => {
    const url = buildWhatsAppTicketUrl({
      toNumber: '',
      name: 'Ritesh',
      booking: { _id: 'b1', tickets: 1, totalPrice: 500 },
      event: {
        name: 'Indie Night',
        eventCode: 'EVT2',
        venue: 'Arena',
        dateTime: '2027-05-01T10:00:00.000Z',
      },
    });

    expect(url).toMatch(/^https:\/\/wa\.me\/\?text=/);
  });
});
