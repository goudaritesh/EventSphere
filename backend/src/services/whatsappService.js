const buildTicketCaption = ({ name, booking, event }) => {
  const formattedDate = new Date(event.dateTime).toLocaleString('en-IN');
  return [
    `EventSphere Ticket Confirmed`,
    `Hi ${name || 'Customer'}, your pass is ready:`,
    `Event: ${event.name} (#${event.eventCode})`,
    `Venue: ${event.venue}`,
    `Date: ${formattedDate}`,
    `Tickets: ${booking.tickets}`,
    `Total Paid: ₹${booking.totalPrice}`,
    `Booking ID: ${booking._id}`,
  ].join('\n');
};

const normalizeRecipientDigits = (phone) => phone.replace(/[^\d]/g, '');

const sendViaMetaCloudApi = async ({ toNumber, caption, qrCodeBuffer }) => {
  const version = process.env.WHATSAPP_API_VERSION || 'v21.0';
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!phoneNumberId || !accessToken) {
    return { sent: false, status: 'skipped_unconfigured' };
  }

  const recipient = normalizeRecipientDigits(toNumber);
  const baseUrl = `https://graph.facebook.com/${version}/${phoneNumberId}`;
  let mediaId = null;

  if (qrCodeBuffer) {
    const form = new FormData();
    form.append('messaging_product', 'whatsapp');
    form.append(
      'file',
      new Blob([qrCodeBuffer], { type: 'image/png' }),
      'ticket-qr.png'
    );

    const mediaRes = await fetch(`${baseUrl}/media`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    });

    if (mediaRes.ok) {
      const mediaData = await mediaRes.json();
      mediaId = mediaData.id || null;
    }
  }

  const messagePayload = mediaId
    ? {
        messaging_product: 'whatsapp',
        to: recipient,
        type: 'image',
        image: { id: mediaId, caption },
      }
    : {
        messaging_product: 'whatsapp',
        to: recipient,
        type: 'text',
        text: { body: caption },
      };

  const msgRes = await fetch(`${baseUrl}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(messagePayload),
  });

  if (!msgRes.ok) {
    const errText = await msgRes.text();
    throw new Error(`Meta WhatsApp API error (${msgRes.status}): ${errText}`);
  }

  const data = await msgRes.json();
  return {
    sent: true,
    provider: 'meta',
    messageId: data?.messages?.[0]?.id || null,
  };
};

const sendViaTwilioApi = async ({ toNumber, caption }) => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM;

  if (!accountSid || !authToken || !from) {
    return { sent: false, status: 'skipped_unconfigured' };
  }

  const formattedTo = toNumber.startsWith('whatsapp:')
    ? toNumber
    : `whatsapp:${toNumber.startsWith('+') ? toNumber : `+${toNumber}`}`;
  const formattedFrom = from.startsWith('whatsapp:') ? from : `whatsapp:${from}`;

  const body = new URLSearchParams({
    From: formattedFrom,
    To: formattedTo,
    Body: caption,
  });

  const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Twilio WhatsApp API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return {
    sent: true,
    provider: 'twilio',
    messageId: data?.sid || null,
  };
};

/**
 * Sends a booking ticket & QR notification via the configured WhatsApp provider
 * (Meta Cloud API or Twilio). Gracefully skips if phone number or provider keys are missing.
 */
const sendWhatsAppTicket = async ({
  toNumber,
  name,
  booking,
  event,
  qrCodeBuffer,
}) => {
  if (!toNumber || !toNumber.trim()) {
    return { sent: false, status: 'skipped_no_number' };
  }

  const provider = (process.env.WHATSAPP_PROVIDER || '').toLowerCase().trim();
  const caption = buildTicketCaption({ name, booking, event });

  if (provider === 'meta') {
    return sendViaMetaCloudApi({ toNumber, caption, qrCodeBuffer });
  }

  if (provider === 'twilio') {
    return sendViaTwilioApi({ toNumber, caption });
  }

  return { sent: false, status: 'skipped_unconfigured' };
};

module.exports = {
  sendWhatsAppTicket,
};
