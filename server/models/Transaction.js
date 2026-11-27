const mongoose = require('mongoose');
const { TRANSACTION_TYPE, TRANSACTION_STATUS } = require('../constants/statuses');

// The LEDGER. One row = one money movement on ONE account.
// A transfer creates two rows (debit + credit) with the same transferGroupId.
// Rows are never deleted. Mistakes are fixed with a reversal/adjustment row.
const transactionSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true },
    type: { type: String, enum: Object.values(TRANSACTION_TYPE), required: true, index: true },
    direction: { type: String, enum: ['credit', 'debit'], required: true },
    account: { type: mongoose.Schema.Types.ObjectId, ref: 'BankAccount', required: true, index: true },
    counterAccount: { type: mongoose.Schema.Types.ObjectId, ref: 'BankAccount' },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true, index: true },
    currency: { type: mongoose.Schema.Types.ObjectId, ref: 'Currency', required: true },
    amount: {
      type: Number,
      required: true,
      min: [1, 'Amount must be greater than zero'],
      validate: { validator: Number.isSafeInteger, message: 'Amount must be an integer in minor units' },
    },
    balanceAfter: { type: Number, required: true },
    description: { type: String, trim: true, maxlength: 200 },
    status: { type: String, enum: Object.values(TRANSACTION_STATUS), default: TRANSACTION_STATUS.COMPLETED },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    performedByRole: { type: String, required: true },
    transferGroupId: { type: String, index: true },
    reason: { type: String, trim: true, maxlength: 300 }, // required for reversals and adjustments
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // checker, when maker-checker was used
    approvalRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'ApprovalRequest' },
    reversalOf: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' },
    reversedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' },
    // Stops double-submit. Same user + same key = same result, money moves once.
    idempotencyKey: { type: String },
  },
  { timestamps: true }
);

transactionSchema.index({ performedBy: 1, idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } });
// The database itself guarantees a transaction can be reversed only ONCE.
// The original row is never edited: a reversal is a NEW row that points to it.
transactionSchema.index({ reversalOf: 1 }, { unique: true, partialFilterExpression: { reversalOf: { $type: 'objectId' } } });
transactionSchema.index({ account: 1, createdAt: -1 });
transactionSchema.index({ branch: 1, createdAt: -1 });

// Financial records must never be deleted.
['deleteOne', 'deleteMany', 'findOneAndDelete', 'findOneAndRemove'].forEach((op) => {
  transactionSchema.pre(op, function () {
    throw new Error('Financial transactions cannot be deleted. Use a reversal instead.');
  });
});
transactionSchema.pre('deleteOne', { document: true, query: false }, function () {
  throw new Error('Financial transactions cannot be deleted. Use a reversal instead.');
});

module.exports = mongoose.model('Transaction', transactionSchema);
