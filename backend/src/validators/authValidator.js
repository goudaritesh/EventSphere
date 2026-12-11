const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must contain at least 2 characters'),
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(8, 'Password must contain at least 8 characters'),
  whatsappNumber: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine(
      (val) => val === '' || /^\+?[1-9]\d{7,14}$/.test(val),
      'Enter a valid WhatsApp number with country code (e.g. +919876543210)'
    ),
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

const verifyOtpSchema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'OTP must be a 6-digit numeric code'),
});

const resendOtpSchema = z.object({
  email: z.string().trim().email('Enter a valid email'),
});

module.exports = {
  registerSchema,
  loginSchema,
  verifyOtpSchema,
  resendOtpSchema,
};
