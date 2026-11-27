const crypto = require("crypto");
const ApiError = require("../utils/ApiError");
const { CSRF_COOKIE, CSRF_HEADER } = require("../constants/security");

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Every POST/PUT/PATCH/DELETE must send the CSRF token in a header.
// It must match the token in the cookie.
module.exports = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();
  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.get(CSRF_HEADER);
  if (!cookieToken || !headerToken)
    return next(
      ApiError.forbidden(
        "Security token missing. Refresh the page.",
        "CSRF_INVALID",
      ),
    );

  const a = Buffer.from(cookieToken);
  const b = Buffer.from(headerToken);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return next(
      ApiError.forbidden(
        "Security token invalid. Refresh the page.",
        "CSRF_INVALID",
      ),
    );
  }
  next();
};
