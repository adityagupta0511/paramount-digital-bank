const mongoose = require('mongoose');
const { APPROVAL_TYPE, APPROVAL_STATUS } = require('../constants/statuses');

// Maker-checker: the "maker" creates this request, a different admin (the "checker") approves or rejects it.
const approvalRequestSchema = new mongoose.Schema(
  {
    type: { type: String, enum: Object.values(APPROVAL_TYPE), required: true, index: true },
    status: { type: String, enum: Object.values(APPROVAL_STATUS), default: APPROVAL_STATUS.PENDING, index: true },
    summary: { type: String, required: true }, // human readable, shown to the checker
    payload: { type: mongoose.Schema.Types.Mixed, required: true }, // exactly what will be executed. Amounts in minor units.
    reason: { type: String, trim: true, maxlength: 300 },
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    requesterRole: { type: String, required: true },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
    account: { type: mongoose.Schema.Types.ObjectId, ref: 'BankAccount' },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    amount: Number,
    currency: { type: mongoose.Schema.Types.ObjectId, ref: 'Currency' },
    idempotencyKey: String,
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    reviewNote: { type: String, trim: true, maxlength: 300 },
    result: { type: mongoose.Schema.Types.Mixed }, // ids of what was created when approved
  },
  { timestamps: true }
);

approvalRequestSchema.index({ requester: 1, idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } });
approvalRequestSchema.index({ status: 1, createdAt: -1 });

['deleteOne', 'deleteMany', 'findOneAndDelete'].forEach((op) => {
  approvalRequestSchema.pre(op, function () { throw new Error('Approval requests cannot be deleted.'); });
});

module.exports = mongoose.model('ApprovalRequest', approvalRequestSchema);
