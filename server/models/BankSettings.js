const mongoose = require('mongoose');

// Only ONE document exists in this collection (key = "main").
// All money values are integers in minor units.
const bankSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },
    branding: {
      bankName: { type: String, default: 'Paramount Bank' },
      logoUrl: String,
      heroImageUrl: String,
      tagline: { type: String, default: 'Banking built on trust.' },
      contactEmail: String,
      contactPhone: String,
      address: String,
      website: String,
      footerText: { type: String, default: 'All rights reserved.' },
    },
    security: {
      maxLoginAttempts: { type: Number, default: 5 },
      lockMinutes: { type: Number, default: 15 },
      beneficiaryCoolingMinutes: { type: Number, default: 0 },
    },
    accountRules: {
      minOpeningBalance: { type: Number, default: 0 },
      minBalance: { type: Number, default: 0 },
    },
    transactionLimits: {
      maxPerTransfer: { type: Number, default: 50000000 }, // 500,000.00
      maxDailyTransfer: { type: Number, default: 100000000 },
      maxPerWithdrawal: { type: Number, default: 20000000 },
      maxPerDeposit: { type: Number, default: 100000000 },
    },
    // Maker-checker: an EMPLOYEE operation at or above the threshold needs an admin's approval. 0 = switched off.
    approvals: {
      depositThreshold: { type: Number, default: 1000000 }, // 10,000.00
      withdrawalThreshold: { type: Number, default: 1000000 },
      accountOpeningThreshold: { type: Number, default: 1000000 },
    },
    notifications: {
      emailEnabled: { type: Boolean, default: false },
      inAppEnabled: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

bankSettingsSchema.statics.getSettings = async function () {
  return this.findOneAndUpdate({ key: 'main' }, { $setOnInsert: { key: 'main' } }, { upsert: true, new: true });
};

module.exports = mongoose.model('BankSettings', bankSettingsSchema);
