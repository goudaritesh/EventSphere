const QRCode = require('qrcode');

/**
 * Generates a QR code (PNG data URL + PNG buffer) encoding booking ticket metadata.
 * @param {object} details
 */
const generateTicketQr = async ({
  bookingId,
  eventCode,
  eventName,
  tickets,
  totalPrice,
  holderEmail,
}) => {
  const payload = JSON.stringify({
    bookingId: String(bookingId),
    eventCode,
    eventName,
    tickets,
    totalPrice,
    holderEmail: holderEmail || '',
    issuer: 'EventSphere',
  });

  const [qrCodeDataUrl, qrCodeBuffer] = await Promise.all([
    QRCode.toDataURL(payload, { width: 260, margin: 2 }),
    QRCode.toBuffer(payload, { width: 260, margin: 2 }),
  ]);

  return { qrCodeDataUrl, qrCodeBuffer };
};

module.exports = {
  generateTicketQr,
};
