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

/**
 * Sends a 6-digit registration verification OTP to the user's email address.
 * Never logs the OTP value.
 * @param {string} toEmail
 * @param {string} otp
 * @param {string} [name]
 */
const sendOtpEmail = async (toEmail, otp, name = 'Customer') => {
  const { transporter, isEthereal } = await createTransporter();
  const configuredFrom = process.env.SMTP_FROM;
  const from =
    configuredFrom && !configuredFrom.includes('.local')
      ? configuredFrom
      : process.env.SMTP_USER
        ? `EventSphere <${process.env.SMTP_USER}>`
        : 'no-reply@eventsphere.local';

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
      console.log(`Ethereal OTP preview URL (SMTP not configured): ${previewUrl}`);
      return { ...info, previewUrl };
    }
  }

  return info;
};

module.exports = {
  sendOtpEmail,
};
