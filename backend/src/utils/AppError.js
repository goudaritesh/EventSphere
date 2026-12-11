class AppError extends Error {
  /**
   * Application-level HTTP error with explicit status code.
   * @param {string} message - Client-safe error message.
   * @param {number} statusCode - HTTP status code.
   */
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

module.exports = AppError;
