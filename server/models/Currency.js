const mongoose = require("mongoose");
const { GENERIC_STATUS } = require("../constants/statuses");

const currencySchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      unique: true,
      match: /^[A-Z]{3}$/,
    },
    name: { type: String, required: true, trim: true },
    symbol: { type: String, required: true, trim: true },
    decimals: { type: Number, default: 2, min: 0, max: 4 }, // 2 => amounts stored in cents/paise
    isDefault: { type: Boolean, default: false },
    // Updated inside account-opening transactions to serialize them against currency changes.
    accountCreationVersion: { type: Number, default: 0, select: false },
    status: {
      type: String,
      enum: Object.values(GENERIC_STATUS),
      default: GENERIC_STATUS.ACTIVE,
    },
    // Optional. Always show rateUpdatedAt next to the rate in the UI.
    exchangeRate: { type: Number, min: 0 }, // 1 unit of this currency = X default currency
    rateSource: String,
    rateUpdatedAt: Date,
  },
  { timestamps: true },
);

// Only one default currency at a time.
currencySchema.index(
  { isDefault: 1 },
  { unique: true, partialFilterExpression: { isDefault: true } },
);

module.exports = mongoose.model("Currency", currencySchema);
