const mongoose = require('mongoose');

const loginActivitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    identifier: String,
    success: { type: Boolean, required: true },
    reason: String,
    ip: String,
    userAgent: String,
    createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 180 }, // auto-delete after 180 days
  },
  { versionKey: false }
);

module.exports = mongoose.model('LoginActivity', loginActivitySchema);
