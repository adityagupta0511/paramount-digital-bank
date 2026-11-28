const mongoose = require("mongoose");
const connectDB = require("./config/db");
const app = require("./app");
const { env, validateEnv } = require("./config/env");

let server;
let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;

  isShuttingDown = true;
  console.log(`${signal} received. Starting graceful shutdown...`);

  const forceExit = setTimeout(() => {
    console.error("Graceful shutdown timed out.");
    process.exit(1);
  }, 10000);

  forceExit.unref();

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }

    await mongoose.disconnect();

    console.log("HTTP server and MongoDB connection closed.");
    process.exitCode = 0;
  } catch (error) {
    console.error("Error during graceful shutdown:", error.message);
    process.exitCode = 1;
  } finally {
    clearTimeout(forceExit);
  }
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

(async () => {
  try {
    if (env.publicPortfolioMode) {
      console.log("Public portfolio mode enabled. MongoDB and interactive API routes are disabled.");
    } else {
      validateEnv();
      await connectDB();
    }

    server = app.listen(env.port, () => {
      console.log(
        `Paramount Bank API running on port ${env.port} (${env.nodeEnv})`,
      );
    });
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
})();
