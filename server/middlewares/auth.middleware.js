const jwt = require("jsonwebtoken");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { verifyAuthToken } = require("../utils/tokens");
const { AUTH_COOKIE } = require("../constants/security");
const { USER_STATUS } = require("../constants/statuses");

/**
 * Checks the login cookie and loads the user from the database.
 * The role ALWAYS comes from the database, never from the request.
 */
const authenticateUser = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) throw ApiError.unauthorized("Please log in to continue");

  let payload;
  try {
    payload = verifyAuthToken(token);
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError)
      throw ApiError.unauthorized(
        "Your session has expired. Please log in again.",
        "SESSION_EXPIRED",
      );
    throw ApiError.unauthorized("Invalid session. Please log in again.");
  }

  const user = await User.findById(payload.sub);
  if (!user)
    throw ApiError.unauthorized("Invalid session. Please log in again.");
  if (user.tokenVersion !== payload.tv)
    throw ApiError.unauthorized(
      "Your session is no longer valid. Please log in again.",
      "SESSION_EXPIRED",
    );
  if (user.status !== USER_STATUS.ACTIVE)
    throw ApiError.forbidden(
      "Your account is inactive. Contact the bank.",
      "ACCOUNT_INACTIVE",
    );

  req.user = user;
  next();
});

module.exports = { authenticateUser };
