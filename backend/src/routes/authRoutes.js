const express = require('express');
const {
  register,
  verifyOtp,
  resendOtp,
  login,
} = require('../controllers/authController');
const validate = require('../middleware/validate');
const {
  registerSchema,
  verifyOtpSchema,
  resendOtpSchema,
  loginSchema,
} = require('../validators/authValidator');

const router = express.Router();

router.post('/register', validate(registerSchema), register);
router.post('/verify-otp', validate(verifyOtpSchema), verifyOtp);
router.post('/resend-otp', validate(resendOtpSchema), resendOtp);
router.post('/login', validate(loginSchema), login);

module.exports = router;
