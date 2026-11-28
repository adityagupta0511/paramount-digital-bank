const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");
const { env } = require("./config/env");
const routes = require("./routes");
const csrf = require("./middlewares/csrf.middleware");
const sanitize = require("./middlewares/sanitize.middleware");
const { globalLimiter } = require("./middlewares/rateLimit.middleware");
const {
  notFoundHandler,
  errorHandler,
} = require("./middlewares/error.middleware");

const app = express();

if (env.isProd) app.set("trust proxy", env.trustProxyHops); // needed behind Render/Heroku/Nginx for correct IP + rate limit

app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "X-CSRF-Token", "Idempotency-Key"],
  }),
);
if (!env.isProd) app.use(morgan("dev"));
app.use(globalLimiter);
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.use(sanitize);
// In the public portfolio deployment, expose only the health endpoint.
// The complete authenticated banking API remains available for local development
// and private deployments when PUBLIC_PORTFOLIO_MODE=false.
app.use("/api", (req, res, next) => {
  if (env.publicPortfolioMode && req.path !== "/health") {
    return res.status(503).json({
      success: false,
      message: "Interactive API features are disabled on this public portfolio deployment.",
    });
  }
  next();
});
app.use("/api", csrf, routes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
