const User = require('../models/User');
const BankSettings = require('../models/BankSettings');
const ApiError = require('../utils/ApiError');

/**
 * Re-checks the password before a sensitive action (transfer, adding a beneficiary).
 * A stolen session alone is not enough to move money.
 * Wrong passwords are counted like failed logins: too many = account locked and the session is ended.
 */
async function verifyPassword(userId, password) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw ApiError.unauthorized();
  if (await user.comparePassword(password)) {
    if (user.failedLoginAttempts) { user.failedLoginAttempts = 0; await user.save(); }
    return;
  }
  const { maxLoginAttempts, lockMinutes } = (await BankSettings.getSettings()).security;
  user.failedLoginAttempts += 1;
  if (user.failedLoginAttempts >= maxLoginAttempts) {
    user.failedLoginAttempts = 0;
    user.lockUntil = new Date(Date.now() + lockMinutes * 60 * 1000);
    user.tokenVersion += 1;
  }
  await user.save();
  throw ApiError.forbidden('Password is incorrect', 'INVALID_PASSWORD');
}

module.exports = { verifyPassword };
