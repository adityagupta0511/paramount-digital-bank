const mongoose = require('mongoose');

// Runs fn(session) inside a MongoDB transaction. All writes succeed together or none do.
// Needs a replica set (MongoDB Atlas always is one). fn may run more than once on transient errors,
// so do not send emails or notifications inside it.
async function runInTransaction(fn) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

module.exports = { runInTransaction };
