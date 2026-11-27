const mongoose = require('mongoose');

const passwordResetTokenSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true }, // only the hash is stored
  expiresAt: { type: Date, required: true, expires: 0 }, // MongoDB deletes it after expiry
  usedAt: Date,
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('PasswordResetToken', passwordResetTokenSchema);
