const ApiError = require("../utils/ApiError");

// Blocks Mongo operator injection: keys that start with "$" or contain ".".
function hasBadKey(value) {
  if (Array.isArray(value)) return value.some(hasBadKey);
  if (value && typeof value === "object") {
    return Object.keys(value).some(
      (k) => k.startsWith("$") || k.includes(".") || hasBadKey(value[k]),
    );
  }
  return false;
}

module.exports = (req, _res, next) => {
  if (hasBadKey(req.body) || hasBadKey(req.query) || hasBadKey(req.params)) {
    return next(
      ApiError.badRequest("Invalid characters in request", "INVALID_INPUT"),
    );
  }
  // A filter left on "All" is sent by the browser as an empty value (?status=&search=).
  // That means "no filter", not an invalid value, so drop it before validation.
  for (const key of Object.keys(req.query || {})) {
    if (req.query[key] === "") delete req.query[key];
  }
  next();
};
