const AppError = require('../utils/AppError');

const PROHIBITED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const containsUnsafeOperator = (value) => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some(containsUnsafeOperator);
  }

  for (const key of Object.keys(value)) {
    if (key.startsWith('$') || key.includes('.') || PROHIBITED_KEYS.has(key)) {
      return true;
    }
    if (containsUnsafeOperator(value[key])) {
      return true;
    }
  }

  return false;
};

/**
 * Blocks MongoDB operator injection ($gt, $ne, $where, etc.), dot-path keys,
 * and prototype pollution keys across request body, query, and params.
 */
const sanitizeRequest = (req, _res, next) => {
  if (
    containsUnsafeOperator(req.body) ||
    containsUnsafeOperator(req.query) ||
    containsUnsafeOperator(req.params)
  ) {
    return next(
      new AppError('Invalid request payload: prohibited query operator', 400)
    );
  }

  return next();
};

module.exports = {
  sanitizeRequest,
  containsUnsafeOperator,
};
