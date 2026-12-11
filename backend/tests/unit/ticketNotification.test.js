const { generateTicketQr } = require('../../src/utils/ticketQr');
const whatsappService = require('../../src/services/whatsappService');

describe('ticketQr and whatsappService unit tests', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    jest.restoreAllMocks();
  });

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

  it('skips WhatsApp sending when user has no registered number', async () => {
    const result = await whatsappService.sendWhatsAppTicket({
      toNumber: '',
      booking: { _id: 'b1', tickets: 1, totalPrice: 500 },
      event: { name: 'Concert', eventCode: 'EVT1', venue: 'Arena', dateTime: new Date().toISOString() },
    });

    expect(result).toEqual({
      sent: false,
      status: 'skipped_no_number',
    });
  });

  it('skips WhatsApp sending gracefully when provider credentials are not configured', async () => {
    delete process.env.WHATSAPP_PROVIDER;
    delete process.env.WHATSAPP_ACCESS_TOKEN;

    const result = await whatsappService.sendWhatsAppTicket({
      toNumber: '+919876543210',
      booking: { _id: 'b1', tickets: 2, totalPrice: 1000 },
      event: { name: 'Concert', eventCode: 'EVT1', venue: 'Arena', dateTime: new Date().toISOString() },
    });

    expect(result).toEqual({
      sent: false,
      status: 'skipped_unconfigured',
    });
  });

  it('sends WhatsApp message with uploaded QR media via Meta Cloud API when configured', async () => {
    process.env.WHATSAPP_PROVIDER = 'meta';
    process.env.WHATSAPP_PHONE_NUMBER_ID = '123456789';
    process.env.WHATSAPP_ACCESS_TOKEN = 'meta-token';

    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'media-qr-1' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ messages: [{ id: 'wamid.123' }] }),
      });

    const result = await whatsappService.sendWhatsAppTicket({
      toNumber: '+919876543210',
      booking: { _id: 'b1', tickets: 2, totalPrice: 1000 },
      event: {
        name: 'JS Conference',
        eventCode: 'EVT1',
        venue: 'Convention Hall',
        dateTime: '2027-05-01T10:00:00.000Z',
      },
      qrCodeBuffer: Buffer.from('fake-png'),
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({
      sent: true,
      provider: 'meta',
      messageId: 'wamid.123',
    });
  });
});
