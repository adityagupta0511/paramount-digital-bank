class ApiError extends Error {
  constructor(statusCode, message, code = 'ERROR', details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
  static badRequest(msg = 'Bad request', code = 'BAD_REQUEST', d) { return new ApiError(400, msg, code, d); }
  static unauthorized(msg = 'Please log in', code = 'UNAUTHORIZED') { return new ApiError(401, msg, code); }
  static forbidden(msg = 'You are not allowed to do this', code = 'FORBIDDEN') { return new ApiError(403, msg, code); }
  static notFound(msg = 'Not found', code = 'NOT_FOUND') { return new ApiError(404, msg, code); }
  static conflict(msg = 'Conflict', code = 'CONFLICT') { return new ApiError(409, msg, code); }
  static tooMany(msg = 'Too many requests', code = 'TOO_MANY_REQUESTS') { return new ApiError(429, msg, code); }
}

module.exports = ApiError;
