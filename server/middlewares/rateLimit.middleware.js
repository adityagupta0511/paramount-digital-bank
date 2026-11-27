const rateLimit = require("express-rate-limit");
const { env } = require("../config/env");

const make = (windowMinutes, max, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max,
    skip: () => env.nodeEnv === "test",
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) =>
      res
        .status(429)
        .json({ success: false, message, code: "TOO_MANY_REQUESTS" }),
  });

exports.globalLimiter = make(
  15,
  600,
  "Too many requests. Please try again later.",
);
exports.authLimiter = make(
  15,
  20,
  "Too many attempts. Please try again in 15 minutes.",
);

// Money-moving and security-sensitive customer actions: transfers, adding beneficiaries.
exports.sensitiveLimiter = make(
  15,
  60,
  "Too many requests for this action. Please slow down.",
);

// Public contact form: limit repeated submissions from the same IP.
exports.contactLimiter = make(
  15,
  5,
  "Too many enquiries submitted. Please try again after 15 minutes.",
);
