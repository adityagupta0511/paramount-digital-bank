const { env } = require('../config/env');
const ApiError = require('../utils/ApiError');

exports.notFoundHandler = (req, _res, next) => next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`, 'ROUTE_NOT_FOUND'));

// One place that turns every error into a safe JSON response.
// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, _req, res, _next) => {
  let status = err.statusCode || 500;
  let message = err.message;
  let code = err.code || 'SERVER_ERROR';
  let details = err.details;

  if (err.name === 'ValidationError' && err.errors) {
    status = 422; code = 'VALIDATION_ERROR';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = details[0]?.message || 'Validation failed';
  } else if (err.code === 11000) {
    status = 409; code = 'DUPLICATE';
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    message = `This ${field} already exists`;
  } else if (err.name === 'CastError') {
    status = 400; code = 'INVALID_ID'; message = 'Invalid ID';
  } else if (err.type === 'entity.parse.failed') {
    status = 400; code = 'INVALID_JSON'; message = 'Invalid JSON body';
  } else if (err.name === 'MulterError') {
    status = 400; code = 'UPLOAD_ERROR';
  }

  // Never show internal error text to users.
  if (status >= 500 && !err.isOperational) {
    console.error(err);
    message = 'Something went wrong. Please try again.';
  }

  const body = { success: false, message, code };
  if (details) body.details = details;
  if (!env.isProd && status >= 500) body.stack = err.stack;
  res.status(status).json(body);
};
