const mongoose = require("mongoose");

// One document per customer-to-customer (or own-account) transfer.
// The money itself is recorded in the ledger (Transaction): one debit row + one credit row.
const transferSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    }, // sender
    receiverCustomer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    fromAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BankAccount",
      required: true,
      index: true,
    },
    toAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BankAccount",
      required: true,
      index: true,
    },
    fromBranch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      required: true,
    },
    toBranch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      required: true,
    },
    beneficiary: { type: mongoose.Schema.Types.ObjectId, ref: "Beneficiary" },
    currency: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Currency",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Amount must be an integer in minor units",
      },
    },
    description: { type: String, trim: true, maxlength: 200 },
    status: {
      type: String,
      enum: ["completed", "reversed"],
      default: "completed",
    },
    debitTransaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction",
      required: true,
    },
    creditTransaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction",
      required: true,
    },
    idempotencyKey: { type: String, required: true },
    completedAt: { type: Date, default: Date.now },
    reversedAt: Date,
  },
  { timestamps: true },
);

// Same customer + same key = same transfer. The database stops a duplicate even under a race.
transferSchema.index({ customer: 1, idempotencyKey: 1 }, { unique: true });
transferSchema.index({ fromBranch: 1, createdAt: -1 });
transferSchema.index({ toBranch: 1, createdAt: -1 });

["deleteOne", "deleteMany", "findOneAndDelete"].forEach((op) => {
  transferSchema.pre(op, function () {
    throw new Error("Transfers cannot be deleted.");
  });
});

module.exports = mongoose.model("Transfer", transferSchema);
