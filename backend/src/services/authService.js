const crypto = require('crypto');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const OtpVerification = require('../models/OtpVerification');
const emailService = require('../services/emailService');
const generateToken = require('../utils/generateToken');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 12;
const OTP_SALT_ROUNDS = 10;
const OTP_EXPIRY_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const PURPOSE_EMAIL_VERIFICATION = 'EMAIL_VERIFICATION';

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isEmailVerified: Boolean(user.isEmailVerified),
  whatsappNumber: user.whatsappNumber || '',
});

const buildAuthResponse = (user) => {
  const token = generateToken(user._id.toString(), user.role);
  return {
    user: sanitizeUser(user),
    token,
  };
};

const generateNumericOtp = () => String(crypto.randomInt(100000, 1000000));

const issueVerificationOtp = async (user) => {
  const otp = generateNumericOtp();
  const otpHash = await bcrypt.hash(otp, OTP_SALT_ROUNDS);
  const now = new Date();

  await OtpVerification.findOneAndUpdate(
    { email: user.email, purpose: PURPOSE_EMAIL_VERIFICATION },
    {
      $set: {
        otpHash,
        expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
        attempts: 0,
        maxAttempts: OTP_MAX_ATTEMPTS,
        lastSentAt: now,
      },
    },
    { upsert: true, new: true }
  );

  const mailInfo = await emailService.sendOtpEmail(user.email, otp, user.name);
  return mailInfo?.previewUrl || null;
};

const registerUser = async ({ name, email, password, whatsappNumber = '' }) => {
  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError('Email is already registered', 409);
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  let user;
  try {
    user = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      role: 'customer',
      isEmailVerified: false,
      whatsappNumber: whatsappNumber.trim(),
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Email is already registered', 409);
    }
    throw error;
  }

  let emailPreviewUrl = null;
  try {
    emailPreviewUrl = await issueVerificationOtp(user);
  } catch (error) {
    await User.deleteOne({ _id: user._id });
    throw error;
  }

  return {
    requiresOtpVerification: true,
    user: sanitizeUser(user),
    ...(emailPreviewUrl ? { emailPreviewUrl } : {}),
  };
};

const verifyRegistrationOtp = async ({ email, otp }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw new AppError('User account not found', 404);
  }

  if (user.isEmailVerified) {
    throw new AppError('Email is already verified', 400);
  }

  const otpRecord = await OtpVerification.findOne({
    email: normalizedEmail,
    purpose: PURPOSE_EMAIL_VERIFICATION,
  });

  if (!otpRecord) {
    throw new AppError('No active OTP found. Please request a new code.', 400);
  }

  if (otpRecord.attempts >= otpRecord.maxAttempts) {
    throw new AppError(
      'Too many failed OTP attempts. Please request a new code.',
      429
    );
  }

  if (otpRecord.expiresAt <= new Date()) {
    throw new AppError('OTP has expired. Please request a new code.', 400);
  }

  const isMatch = await bcrypt.compare(otp, otpRecord.otpHash);
  if (!isMatch) {
    const updated = await OtpVerification.findOneAndUpdate(
      { _id: otpRecord._id },
      { $inc: { attempts: 1 } },
      { new: true }
    );

    if (updated && updated.attempts >= updated.maxAttempts) {
      throw new AppError(
        'Too many failed OTP attempts. Please request a new code.',
        429
      );
    }
    throw new AppError('Invalid verification code', 400);
  }

  user.isEmailVerified = true;
  await user.save();
  await OtpVerification.deleteOne({ _id: otpRecord._id });

  return buildAuthResponse(user);
};

const resendRegistrationOtp = async ({ email }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw new AppError('User account not found', 404);
  }

  if (user.isEmailVerified) {
    throw new AppError('Email is already verified', 400);
  }

  const existingOtp = await OtpVerification.findOne({
    email: normalizedEmail,
    purpose: PURPOSE_EMAIL_VERIFICATION,
  });

  if (existingOtp) {
    const elapsedMs = Date.now() - existingOtp.lastSentAt.getTime();
    if (elapsedMs < OTP_RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.ceil(
        (OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000
      );
      throw new AppError(
        `Please wait ${waitSeconds}s before requesting a new OTP.`,
        429
      );
    }
  }

  const emailPreviewUrl = await issueVerificationOtp(user);
  return emailPreviewUrl ? { emailPreviewUrl } : {};
};

const loginUser = async ({ email, password }) => {
  const user = await User.findOne({
    email: email.toLowerCase().trim(),
  }).select('+password');

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordCorrect = await bcrypt.compare(password, user.password);
  if (!isPasswordCorrect) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.isEmailVerified) {
    throw new AppError(
      'Please verify your email with the OTP sent to your inbox before logging in',
      403
    );
  }

  return buildAuthResponse(user);
};

module.exports = {
  registerUser,
  verifyRegistrationOtp,
  resendRegistrationOtp,
  loginUser,
};
