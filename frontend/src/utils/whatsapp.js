import { formatDateTime } from './formatters';

export const buildWhatsAppShareUrl = ({
  whatsappNumber,
  userName = 'Customer',
  booking,
  event,
}) => {
  const formattedDate = event?.dateTime
    ? formatDateTime(event.dateTime)
    : 'Upcoming';

  const message = [
    '*EventSphere Booking Confirmed*',
    `Hi ${userName}, here is your ticket summary:`,
    `Event: ${event?.name || 'Event'} (${event?.eventCode || 'N/A'})`,
    `Venue: ${event?.venue || 'TBD'}`,
    `Date: ${formattedDate}`,
    `Tickets: ${booking?.tickets ?? 1}`,
    `Total Paid: ₹${booking?.totalPrice ?? 0}`,
    `Booking ID: ${booking?._id || ''}`,
  ].join('\n');

  const digits = String(whatsappNumber || '').replace(/\D/g, '');
  const encodedText = encodeURIComponent(message);

  return digits
    ? `https://wa.me/${digits}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
};
