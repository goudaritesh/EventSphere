/**
 * Builds a zero-cost WhatsApp Click-to-Chat URL pre-filled with the
 * customer's EventSphere booking confirmation details.
 */
const buildWhatsAppTicketUrl = ({
  toNumber,
  name = 'Customer',
  booking,
  event,
}) => {
  const formattedDate = event?.dateTime
    ? new Date(event.dateTime).toLocaleString('en-IN')
    : 'Upcoming';

  const message = [
    `*EventSphere Booking Confirmed*`,
    `Hi ${name}, here is your ticket summary:`,
    `Event: ${event?.name || 'Event'} (${event?.eventCode || 'N/A'})`,
    `Venue: ${event?.venue || 'TBD'}`,
    `Date: ${formattedDate}`,
    `Tickets: ${booking?.tickets ?? 1}`,
    `Total Paid: ₹${booking?.totalPrice ?? 0}`,
    `Booking ID: ${booking?._id || ''}`,
  ].join('\n');

  const digits = String(toNumber || '').replace(/\D/g, '');
  const encodedText = encodeURIComponent(message);

  if (digits) {
    return `https://wa.me/${digits}?text=${encodedText}`;
  }

  return `https://wa.me/?text=${encodedText}`;
};

module.exports = {
  buildWhatsAppTicketUrl,
};
