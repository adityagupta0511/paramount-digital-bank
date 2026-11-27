const bcrypt = require('bcrypt');
const User = require('../models/User');
const LoginActivity = require('../models/LoginActivity');
const LoginFailure = require('../models/LoginFailure');
const PasswordResetToken = require('../models/PasswordResetToken');
const ApiError = require('../utils/ApiError');
const sendEmail = require('../utils/sendEmail');
const { env } = require('../config/env');
const { randomToken, sha256, signAuthToken } = require('../utils/tokens');
const { USER_STATUS } = require('../constants/statuses');
const { ROLES } = require('../constants/roles');
const { getEffectivePermissions } = require('../constants/permissions');
const { RESET_TOKEN_MINUTES } = require('../constants/security');
const BankSettings = require('../models/BankSettings');
const { logAudit } = require('./audit.service');
const { notify } = require('./notification.service');

// Used so "user not found" takes the same time as "wrong password".
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', env.bcryptRounds);
const INVALID = () => ApiError.unauthorized('Invalid login details', 'INVALID_CREDENTIALS');

// The only user fields the frontend may see.
function toSafeUser(user) {
  return {
    id: String(user._id),
    role: user.role,
    fullName: user.fullName,
    email: user.email,
    username: user.username,
    phone: user.phone,
    status: user.status,
    branch: user.branch,
    employeeCode: user.employeeCode,
    customerNumber: user.customerNumber,
    permissions: getEffectivePermissions(user),
    mustChangePassword: user.mustChangePassword,
    lastLoginAt: user.lastLoginAt,
  };
}

async function recordLogin({ user, identifier, success, reason, req }) {
  try {
    await LoginActivity.create({ user: user?._id, identifier, success, reason, ip: req.ip, userAgent: req.get('user-agent') });
  } catch (err) {
    console.error('Login activity failed:', err.message);
  }
}

// Account-wide lock only starts after this many times the per-IP limit: it stops attacks spread over many IPs,
// but a single attacker can no longer lock a customer out cheaply.
const ACCOUNT_WIDE_FACTOR = 4;

async function failedFromIp(userId, ip, max, lockMinutes) {
  const now = new Date();
  const key = { user: userId, ip };
  await LoginFailure.deleteOne({ ...key, expireAt: { $lte: now } }); // an old window has ended
  const rec = await LoginFailure.findOneAndUpdate(
    key,
    { $inc: { count: 1 }, $setOnInsert: { expireAt: new Date(now.getTime() + lockMinutes * 60 * 1000) } },
    { upsert: true, new: true },
  ).catch(async (err) => {
    if (err.code !== 11000) throw err; // two parallel first failures: the other one created it, count on top of it
    return LoginFailure.findOneAndUpdate(key, { $inc: { count: 1 } }, { new: true });
  });
  if (rec && rec.count >= max) {
    const until = new Date(now.getTime() + lockMinutes * 60 * 1000);
    await LoginFailure.updateOne(key, { $set: { count: 0, lockUntil: until, expireAt: until } });
  }
}

async function login({ identifier, password, role }, req) {
  const { maxLoginAttempts: MAX_LOGIN_ATTEMPTS, lockMinutes: LOCK_MINUTES } = (await BankSettings.getSettings()).security;
  const id = identifier.trim().toLowerCase();
  const user = await User.findOne({ $or: [{ email: id }, { username: id }] }).select('+passwordHash');

  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    await recordLogin({ identifier: id, success: false, reason: 'unknown_user', req });
    throw INVALID();
  }

  const ipLocked = await LoginFailure.exists({ user: user._id, ip: req.ip, lockUntil: { $gt: new Date() } });
  if ((user.lockUntil && user.lockUntil > new Date()) || ipLocked) {
    await recordLogin({ user, identifier: id, success: false, reason: 'locked', req });
    throw ApiError.tooMany(`Too many failed attempts. Try again in ${LOCK_MINUTES} minutes.`, 'ACCOUNT_LOCKED');
  }

  const passwordOk = await user.comparePassword(password);
  // Wrong login door (e.g. a customer using the Admin form) is treated like a wrong password.
  if (!passwordOk || user.role !== role) {
    await failedFromIp(user._id, req.ip, MAX_LOGIN_ATTEMPTS, LOCK_MINUTES);
    user.failedLoginAttempts += 1;
    if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS * ACCOUNT_WIDE_FACTOR) {
      user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
      user.failedLoginAttempts = 0;
    }
    await user.save();
    await recordLogin({ user, identifier: id, success: false, reason: passwordOk ? 'wrong_role' : 'wrong_password', req });
    throw INVALID();
  }

  if (user.status !== USER_STATUS.ACTIVE) {
    await recordLogin({ user, identifier: id, success: false, reason: 'inactive', req });
    throw ApiError.forbidden('Your account is inactive. Contact the bank.', 'ACCOUNT_INACTIVE');
  }

  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save();
  await LoginFailure.deleteMany({ user: user._id, ip: req.ip });

  await recordLogin({ user, identifier: id, success: true, req });
  await logAudit({ actor: user, action: 'auth.login', entityType: 'User', entityId: user._id, req });

  return { user: toSafeUser(user), token: signAuthToken(user) };
}

// Always behaves the same, whether the email exists or not (no account guessing).
async function forgotPassword(email, req) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || user.status !== USER_STATUS.ACTIVE) return;

  await PasswordResetToken.deleteMany({ user: user._id, usedAt: { $exists: false } });
  const rawToken = randomToken(32);
  await PasswordResetToken.create({
    user: user._id,
    tokenHash: sha256(rawToken),
    expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000),
  });

  const link = `${env.clientUrl}/reset-password?token=${rawToken}`;
  // Not awaited on purpose: waiting for the mail server would make "email exists" slower than
  // "email unknown", which lets an attacker find out who has an account. sendEmail never throws.
  sendEmail({
    to: user.email,
    subject: 'Reset your Paramount Bank password',
    text: `Hello ${user.fullName},\n\nUse this link to reset your password. It works for ${RESET_TOKEN_MINUTES} minutes:\n${link}\n\nIf you did not ask for this, ignore this email.`,
  }).catch(() => {});
  await logAudit({ actor: user, action: 'auth.forgot_password', entityType: 'User', entityId: user._id, req });
}

async function resetPassword({ token, newPassword }, req) {
  const record = await PasswordResetToken.findOne({
    tokenHash: sha256(token),
    usedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  });
  if (!record) throw ApiError.badRequest('This reset link is invalid or has expired', 'RESET_TOKEN_INVALID');

  const user = await User.findById(record.user).select('+passwordHash');
  if (!user || user.status !== USER_STATUS.ACTIVE) throw ApiError.badRequest('This reset link is invalid or has expired', 'RESET_TOKEN_INVALID');

  user.passwordHash = await User.hashPassword(newPassword);
  user.tokenVersion += 1; // logs the user out everywhere
  user.mustChangePassword = false;
  await LoginFailure.deleteMany({ user: user._id });
  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;
  await user.save();

  record.usedAt = new Date();
  await record.save();

  await logAudit({ actor: user, action: 'auth.reset_password', entityType: 'User', entityId: user._id, req });
  await notify(user._id, { title: 'Password changed', message: 'Your password was reset. If this was not you, contact the bank now.', type: 'security', emailText: 'Your password was reset. If this was not you, contact the bank now.' });
}

async function changePassword(userId, { currentPassword, newPassword }, req) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!(await user.comparePassword(currentPassword))) throw ApiError.badRequest('Current password is wrong', 'WRONG_PASSWORD');
  if (await user.comparePassword(newPassword)) throw ApiError.badRequest('New password must be different from the current one', 'SAME_PASSWORD');

  user.passwordHash = await User.hashPassword(newPassword);
  user.tokenVersion += 1; // all other sessions end
  user.mustChangePassword = false;
  await user.save();

  await logAudit({ actor: user, action: 'auth.change_password', entityType: 'User', entityId: user._id, req });
  if (user.role === ROLES.CUSTOMER || user.role === ROLES.EMPLOYEE) {
    await notify(user._id, { title: 'Password changed', message: 'Your password was changed. If this was not you, contact the bank now.', type: 'security', emailText: 'Your password was changed. If this was not you, contact the bank now.' });
  }
  return { user: toSafeUser(user), token: signAuthToken(user) }; // new token keeps THIS session alive
}

module.exports = { login, forgotPassword, resetPassword, changePassword, toSafeUser };
