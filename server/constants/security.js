module.exports = Object.freeze({
  MAX_LOGIN_ATTEMPTS: 5,
  LOCK_MINUTES: 15,
  RESET_TOKEN_MINUTES: 30,
  AUTH_COOKIE: "pb_token",
  CSRF_COOKIE: "pb_csrf",
  CSRF_HEADER: "x-csrf-token",
});
