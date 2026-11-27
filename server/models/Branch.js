const mongoose = require('mongoose');
const { GENERIC_STATUS } = require('../constants/statuses');

const branchSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    code: { type: String, required: true, trim: true, uppercase: true, unique: true }, // e.g. "PB001"
    address: { line1: String, city: String, state: String, postalCode: String, country: String },
    phone: String,
    email: { type: String, lowercase: true, trim: true },
    manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: Object.values(GENERIC_STATUS), default: GENERIC_STATUS.ACTIVE },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Branch', branchSchema);
