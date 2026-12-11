const mongoose = require('mongoose');
const AppError = require('./AppError');

const assertValidObjectId = (id, label = 'resource ID') => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
};

module.exports = assertValidObjectId;
