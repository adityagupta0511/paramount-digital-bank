const path = require("path");
require("dotenv").config();

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  publicPortfolioMode: process.env.PUBLIC_PORTFOLIO_MODE === "true",
  port: Number(process.env.PORT) || 8080,
  dbUrl: process.env.DB_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresMinutes: Number(process.env.JWT_EXPIRES_MINUTES) || 60,
  // no trailing slash: browsers send the origin without one, so CORS would never match
  clientUrl: (process.env.CLIENT_URL || "http://localhost:5173").trim().replace(/\/+$/, ""),
  uploadDir: process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads"),
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 12,
  storageDriver: (process.env.STORAGE_DRIVER || "local").toLowerCase(),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    folder: process.env.CLOUDINARY_FOLDER || "paramount-bank",
  },
  // How many proxies sit in front of the API in production. Render alone = 1.
  // Vercel forwarding /api to Render = 2 (otherwise every visitor looks like the same Vercel IP and shares
  // one rate limit and one lock-out counter).
  trustProxyHops: Math.min(5, Math.max(1, Number(process.env.TRUST_PROXY_HOPS) || 1)),
  cookieSameSite: process.env.COOKIE_SAMESITE || "lax",
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from:
      process.env.MAIL_FROM ||
      "Paramount Bank <no-reply@paramountbank.example>",
  },
};

// Called by server.js before starting. Fails early with a clear message.
function validateEnv() {
  const problems = [];
  if (!env.dbUrl || env.dbUrl.startsWith("YOUR_"))
    problems.push("DB_URL is not set");
  if (
    !env.jwtSecret ||
    env.jwtSecret.length < 32 ||
    env.jwtSecret.startsWith("REPLACE_")
  ) {
    problems.push(
      "JWT_SECRET must be a random string of at least 32 characters",
    );
  }
  if (!["local", "cloudinary"].includes(env.storageDriver)) {
    problems.push("STORAGE_DRIVER must be local or cloudinary");
  }
  if (env.storageDriver === "cloudinary") {
    const c = env.cloudinary;
    if (!c.cloudName || !c.apiKey || !c.apiSecret) {
      problems.push(
        "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are required when STORAGE_DRIVER=cloudinary",
      );
    }
  }
  if (env.isProd && !env.smtp.host) {
    console.warn("WARNING: SMTP_HOST is not set in production. Password-reset emails cannot be sent.");
  }
  if (env.isProd && env.storageDriver === "local") {
    console.warn(
      "WARNING: STORAGE_DRIVER=local in production. Uploaded files are lost on every redeploy on Render. Use cloudinary.",
    );
  }
  if (problems.length) {
    throw new Error(
      `Invalid server/.env configuration:\n - ${problems.join("\n - ")}`,
    );
  }
}

module.exports = { env, validateEnv };
