const nodemailer = require('nodemailer');

const createTransporter = () => {
  if (
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  ) {
    const port = Number(process.env.SMTP_PORT) || 587;
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  // Fallback transport when SMTP credentials are not configured locally.
  return nodemailer.createTransport({ jsonTransport: true });
};

/**
 * Sends a 6-digit registration verification OTP to the user's email address.
 * Never logs the OTP value.
 * @param {string} toEmail
 * @param {string} otp
 * @param {string} [name]
 */
const sendOtpEmail = async (toEmail, otp, name = 'Customer') => {
  const transporter = createTransporter();
  const from =
    process.env.SMTP_FROM ||
    process.env.SMTP_USER ||
    'no-reply@eventsphere.local';

  return transporter.sendMail({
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
};

module.exports = {
  sendOtpEmail,
};
