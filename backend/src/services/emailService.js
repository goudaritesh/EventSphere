const nodemailer = require('nodemailer');

let cachedEtherealTransporter = null;

const hasSmtpConfig = () =>
  Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );

const createTransporter = async () => {
  if (hasSmtpConfig()) {
    const port = Number(process.env.SMTP_PORT) || 587;
    return {
      transporter: nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      }),
      isEthereal: false,
    };
  }

  if (process.env.NODE_ENV !== 'test') {
    try {
      if (!cachedEtherealTransporter) {
        const testAccount = await nodemailer.createTestAccount();
        cachedEtherealTransporter = nodemailer.createTransport({
          host: testAccount.smtp.host,
          port: testAccount.smtp.port,
          secure: testAccount.smtp.secure,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass,
          },
        });
      }
      return { transporter: cachedEtherealTransporter, isEthereal: true };
    } catch {
      // Fall through to jsonTransport if offline.
    }
  }

  return {
    transporter: nodemailer.createTransport({ jsonTransport: true }),
    isEthereal: false,
  };
};

const resolveSender = () => {
  const configuredFrom = process.env.SMTP_FROM;
  if (configuredFrom && !configuredFrom.includes('.local')) {
    return configuredFrom;
  }
  if (process.env.SMTP_USER) {
    return `EventSphere <${process.env.SMTP_USER}>`;
  }
  return 'no-reply@eventsphere.local';
};

/**
 * Sends a 6-digit registration verification OTP to the user's email address.
 * Never logs the OTP value.
 */
const sendOtpEmail = async (toEmail, otp, name = 'Customer') => {
  const { transporter, isEthereal } = await createTransporter();
  const from = resolveSender();

  const info = await transporter.sendMail({
    from,
    to: toEmail,
    subject: 'EventSphere – Verify Your Email Address',
    text: `Hi ${name},\n\nYour EventSphere verification code is: ${otp}\nThis code expires in 5 minutes.\n\nIf you did not create an EventSphere account, please ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #4f46e5;">Verify your EventSphere email</h2>
        <p>Hi ${name},</p>
        <p>Use the 6-digit verification code below to activate your account. It expires in <strong>5 minutes</strong>:</p>
        <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 16px; background: #f3f4f6; text-align: center; border-radius: 8px; margin: 20px 0;">
          ${otp}
        </div>
        <p style="color: #6b7280; font-size: 13px;">If you did not request this code, you can safely ignore this email.</p>
      </div>
    `,
  });

  if (isEthereal) {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(
        `Ethereal OTP preview URL (SMTP not configured): ${previewUrl}`
      );
      return { ...info, previewUrl };
    }
  }

  return info;
};

/**
 * Sends a mail payload using the configured transporter and appends an
 * Ethereal preview URL when running against test accounts.
 */
const deliverEmail = async (mailOptions) => {
  const { transporter, isEthereal } = await createTransporter();
  const from = resolveSender();

  const info = await transporter.sendMail({
    from,
    ...mailOptions,
  });

  if (isEthereal) {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      return { ...info, previewUrl };
    }
  }

  return info;
};

/**
 * Sends a confirmed event ticket pass email with an inline PNG QR code.
 */
const sendBookingTicketEmail = async ({
  toEmail,
  name = 'Customer',
  booking,
  event,
  qrCodeBuffer,
}) => {
  const formattedDate = new Date(event.dateTime).toLocaleString('en-IN');

  const attachments = qrCodeBuffer
    ? [
        {
          filename: `ticket-${booking._id}.png`,
          content: qrCodeBuffer,
          cid: 'ticket-qr',
        },
      ]
    : [];

  return deliverEmail({
    to: toEmail,
    subject: `EventSphere Ticket Confirmed – ${event.name} (#${event.eventCode})`,
    text: `Hi ${name},\n\nYour booking is confirmed!\nEvent: ${event.name} (${event.eventCode})\nVenue: ${event.venue}\nDate & Time: ${formattedDate}\nTickets: ${booking.tickets}\nTotal Paid: ₹${booking.totalPrice}\nBooking ID: ${booking._id}\n\nShow the attached QR code at the venue entrance.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #0f172a; margin-bottom: 4px;">Your EventSphere Ticket is Confirmed</h2>
        <p style="color: #475569; margin-top: 0;">Hi ${name}, present this QR pass at entry.</p>
        <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 4px 0;"><strong>Event:</strong> ${event.name} (#${event.eventCode})</p>
          <p style="margin: 4px 0;"><strong>Venue:</strong> ${event.venue}</p>
          <p style="margin: 4px 0;"><strong>Date &amp; Time:</strong> ${formattedDate}</p>
          <p style="margin: 4px 0;"><strong>Tickets:</strong> ${booking.tickets}</p>
          <p style="margin: 4px 0;"><strong>Total Paid:</strong> ₹${booking.totalPrice}</p>
          <p style="margin: 4px 0; font-family: monospace;"><strong>Booking ID:</strong> ${booking._id}</p>
        </div>
        ${
          qrCodeBuffer
            ? `<div style="text-align: center; margin: 20px 0;"><img src="cid:ticket-qr" alt="Ticket QR Code" style="width: 180px; height: 180px;" /></div>`
            : ''
        }
      </div>
    `,
    attachments,
  });
};

/**
 * Sends a booking cancellation confirmation email when a customer cancels tickets.
 */
const sendBookingCancellationEmail = async ({
  toEmail,
  name = 'Customer',
  booking,
  event,
}) => {
  const formattedDate = new Date(event.dateTime).toLocaleString('en-IN');

  return deliverEmail({
    to: toEmail,
    subject: `EventSphere Booking Cancelled – ${event.name} (#${event.eventCode})`,
    text: `Hi ${name},\n\nYour EventSphere booking has been cancelled and ${booking.tickets} seat(s) have been released.\nEvent: ${event.name} (${event.eventCode})\nVenue: ${event.venue}\nScheduled Date & Time: ${formattedDate}\nTickets Cancelled: ${booking.tickets}\nOriginal Amount: ₹${booking.totalPrice}\nBooking ID: ${booking._id}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #0f172a; margin-bottom: 4px;">Booking Cancelled</h2>
        <p style="color: #475569; margin-top: 0;">Hi ${name}, your tickets have been cancelled and seats restored.</p>
        <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 4px 0;"><strong>Event:</strong> ${event.name} (#${event.eventCode})</p>
          <p style="margin: 4px 0;"><strong>Venue:</strong> ${event.venue}</p>
          <p style="margin: 4px 0;"><strong>Scheduled Date &amp; Time:</strong> ${formattedDate}</p>
          <p style="margin: 4px 0;"><strong>Tickets Cancelled:</strong> ${booking.tickets}</p>
          <p style="margin: 4px 0;"><strong>Original Amount:</strong> ₹${booking.totalPrice}</p>
          <p style="margin: 4px 0; font-family: monospace;"><strong>Booking ID:</strong> ${booking._id}</p>
        </div>
      </div>
    `,
  });
};

module.exports = {
  sendOtpEmail,
  sendBookingTicketEmail,
  sendBookingCancellationEmail,
};
