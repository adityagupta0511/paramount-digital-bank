const mongoose = require("mongoose");

const beneficiarySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    account: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BankAccount",
      required: true,
    },
    accountNumber: { type: String, required: true },
    accountHolderName: { type: String, required: true, trim: true },
    nickname: { type: String, trim: true, maxlength: 50 },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    // Money can be sent only after this time ("cooling-off" period, set by admin in settings).
    activeFrom: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

beneficiarySchema.index({ owner: 1, accountNumber: 1 }, { unique: true });

module.exports = mongoose.model("Beneficiary", beneficiarySchema);
