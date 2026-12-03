class AppError extends Error {
  constructor(status, message, statusCode) {
    super(message);
    this.statusText = status;
    this.statusCode = statusCode;
  }
}

exports.createError = (status, message, statusCode) => new AppError(status, message, statusCode);