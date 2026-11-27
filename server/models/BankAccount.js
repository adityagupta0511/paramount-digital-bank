const mongoose = require('mongoose');
const { ACCOUNT_STATUS, ACCOUNT_TYPES } = require('../constants/statuses');

// IMPORTANT: balance is stored as an INTEGER in minor units (cents/paise).
// 100.50 is stored as 10050. This avoids floating point money bugs.
const bankAccountSchema = new mongoose.Schema(
  {
    accountNumber: { type: String, required: true, unique: true, match: /^\d{12}$/ },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true, index: true },
    currency: { type: mongoose.Schema.Types.ObjectId, ref: 'Currency', required: true },
    type: { type: String, enum: ACCOUNT_TYPES, required: true },
    balance: {
      type: Number,
      default: 0,
      min: [0, 'Balance cannot be negative'],
      validate: { validator: Number.isSafeInteger, message: 'Balance must be an integer in minor units' },
    },
    status: { type: String, enum: Object.values(ACCOUNT_STATUS), default: ACCOUNT_STATUS.ACTIVE, index: true },
    openedAt: { type: Date, default: Date.now },
    openedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    statusReason: String,
    // true while the account is not inactive. Used for the "no duplicate open account" rule.
    isOpen: { type: Boolean, default: true },
  },
  { timestamps: true }
);

bankAccountSchema.index({ branch: 1, status: 1 });

// A customer can have only ONE open account per type + currency (blocks duplicates, even under race conditions).
bankAccountSchema.index(
  { customer: 1, type: 1, currency: 1 },
  { unique: true, partialFilterExpression: { isOpen: true } }
);

bankAccountSchema.pre('validate', function (next) {
  this.isOpen = this.status !== ACCOUNT_STATUS.INACTIVE;
  next();
});

module.exports = mongoose.model('BankAccount', bankAccountSchema);
