const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { env } = require("../config/env");
const { AUTH_COOKIE, CSRF_COOKIE } = require("../constants/security");

const maxAgeMs = () => env.jwtExpiresMinutes * 60 * 1000;

exports.signAuthToken = (user) =>
  jwt.sign(
    { sub: String(user._id), role: user.role, tv: user.tokenVersion },
    env.jwtSecret,
    {
      algorithm: "HS256",
      expiresIn: `${env.jwtExpiresMinutes}m`,
    },
  );

exports.verifyAuthToken = (token) => jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });

const baseCookie = () => ({
  secure: env.isProd,
  sameSite: env.cookieSameSite,
  path: "/",
});

exports.setAuthCookie = (res, token) =>
  res.cookie(AUTH_COOKIE, token, {
    ...baseCookie(),
    httpOnly: true,
    maxAge: maxAgeMs(),
  });

exports.clearAuthCookie = (res) =>
  res.clearCookie(AUTH_COOKIE, { ...baseCookie(), httpOnly: true });

// CSRF token: random value, stored in a cookie AND returned to the frontend.
// The frontend sends it back in a header. An attacker's site cannot read it.

exports.issueCsrfToken = (res) => {
  const token = crypto.randomBytes(32).toString("hex");

  res.cookie(CSRF_COOKIE, token, {
    ...baseCookie(),
    httpOnly: true,
    maxAge: maxAgeMs(),
  });

  return token;
};

exports.randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString("hex");
exports.sha256 = (value) =>
  crypto.createHash("sha256").update(value).digest("hex");
