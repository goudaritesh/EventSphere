const {
  registerUser,
  verifyRegistrationOtp,
  resendRegistrationOtp,
  loginUser,
} = require('../services/authService');

const register = async (req, res, next) => {
  try {
    const result = await registerUser(req.body);
    return res.status(201).json({
      success: true,
      message:
        'Registration successful. Please verify the OTP sent to your email.',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

const verifyOtp = async (req, res, next) => {
  try {
    const result = await verifyRegistrationOtp(req.body);
    return res.status(200).json({
      success: true,
      message: 'Email verified successfully',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

const resendOtp = async (req, res, next) => {
  try {
    const result = await resendRegistrationOtp(req.body);
    return res.status(200).json({
      success: true,
      message: 'A new verification OTP has been sent to your email.',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const result = await loginUser(req.body);
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  register,
  verifyOtp,
  resendOtp,
  login,
};
