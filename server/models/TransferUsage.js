const mongoose = require('mongoose');

// How much one customer has sent today (UTC day). Updated with an atomic conditional
// increment, so two simultaneous transfers cannot both slip under the daily limit.
const transferUsageSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  day: { type: String, required: true }, // "2026-11-10"
  total: { type: Number, default: 0, min: 0 },
});
transferUsageSchema.index({ customer: 1, day: 1 }, { unique: true });

module.exports = mongoose.model('TransferUsage', transferUsageSchema);
