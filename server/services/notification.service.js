const Notification = require('../models/Notification');
const User = require('../models/User');
const { paginate } = require('../utils/pagination');
const ApiError = require('../utils/ApiError');
const BankSettings = require('../models/BankSettings');
const sendEmail = require('../utils/sendEmail');

// Creates an in-app notification. Never throws.
// Keep messages free of balances and account numbers.
async function notify(userId, { title, message, type = 'info', link, emailText }) {
  try {
    const note = await Notification.create({ user: userId, title, message, type, link });
    if (emailText) sendUserEmail(userId, title, emailText); // not awaited: a slow or broken mail server must never delay or undo a banking action
    return note;
  } catch (err) {
    console.error('Notification failed:', err.message);
    return null;
  }
}

// Emails the user ONLY if the admin enabled email in settings. Never throws.
// Rule: no balances or account numbers in email text. Only a reference and a short sentence.
async function sendUserEmail(userId, subject, text) {
  try {
    const settings = await BankSettings.getSettings();
    if (!settings.notifications.emailEnabled) return false;
    const user = await User.findById(userId).select('email fullName status');
    if (!user || user.status !== 'active') return false;
    return await sendEmail({
      to: user.email,
      subject: `${settings.branding.bankName}: ${subject}`,
      text: `Hello ${user.fullName},\n\n${text}\n\nFor your security we never put balances or account numbers in emails. Please log in to see the details.`,
    });
  } catch (err) {
    console.error('Email notification failed:', err.message);
    return false;
  }
}

// Sends the same notification to every active admin (except one, e.g. the admin who did the action).
async function notifyAdmins(payload, excludeUserId) {
  try {
    const admins = await User.find({ role: 'admin', status: 'active' }).select('_id');
    const docs = admins.filter((a) => String(a._id) !== String(excludeUserId)).map((a) => ({ ...payload, user: a._id }));
    if (docs.length) await Notification.insertMany(docs);
  } catch (err) {
    console.error('Admin notification failed:', err.message);
  }
}

async function listMine(actor, q) {
  const filter = { user: actor._id };
  if (q.unread === true || q.unread === 'true') filter.isRead = false;
  const result = await paginate(Notification, filter, q, { sortable: ['createdAt'] });
  result.meta.unreadCount = await Notification.countDocuments({ user: actor._id, isRead: false });
  return result;
}

async function markRead(actor, { id }) {
  const n = await Notification.findOneAndUpdate({ _id: id, user: actor._id }, { isRead: true }, { new: true });
  if (!n) throw ApiError.notFound();
  return n;
}

async function markAllRead(actor) {
  const r = await Notification.updateMany({ user: actor._id, isRead: false }, { isRead: true });
  return { updated: r.modifiedCount };
}

module.exports = { notify, notifyAdmins, sendUserEmail, listMine, markRead, markAllRead };
