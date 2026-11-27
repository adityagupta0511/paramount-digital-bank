const fs = require("fs/promises");
const path = require("path");
const { env } = require("../../config/env");

// Local disk storage: used for development, tests and single-server setups.
// Private files are NEVER served by a static route.
const dirFor = (isPublic) => path.join(env.uploadDir, isPublic ? "public" : "private");

module.exports = {
  name: "local",
  async save({ storedName, buffer, isPublic }) {
    const dir = dirFor(isPublic);
    await fs.mkdir(dir, { recursive: true, mode: 0o700 });
    await fs.writeFile(path.join(dir, storedName), buffer, { flag: "wx", mode: 0o600 });
  },
  async read({ storedName, isPublic }) {
    return fs.readFile(path.join(dirFor(isPublic), storedName));
  },
  async remove({ storedName, isPublic }) {
    await fs.rm(path.join(dirFor(isPublic), storedName), { force: true });
  },
};
