const { registerUser, loginUser } = require('../services/authService');

const register = async (req, res, next) => {
  try {
    const result = await registerUser(req.body);
    return res.status(201).json({
      success: true,
      message: 'Registration successful',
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
  login,
};
