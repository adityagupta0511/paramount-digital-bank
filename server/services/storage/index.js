const { env } = require("../../config/env");
const local = require("./local");
const cloudinary = require("./cloudinary");

// STORAGE_DRIVER=local (default) or cloudinary. A record remembers which driver
// holds its file, so old local files stay readable after switching.
const drivers = { local, cloudinary };
const current = () => drivers[env.storageDriver] || local;
const forRecord = (u) => drivers[u.storage || "local"] || local;

module.exports = { drivers, current, forRecord };
