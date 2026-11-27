const mongoose = require('mongoose');
const { ACCOUNT_TYPES } = require('../constants/statuses');

const accountApplicationSchema = new mongoose.Schema({
  applicationNumber: { type: String, required: true, unique: true, index: true },
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, index: true },
  phone: { type: String, required: true, trim: true, maxlength: 20 },
  dateOfBirth: { type: Date, required: true },
  address: {
    line1: { type: String, required: true, trim: true, maxlength: 120 },
    line2: { type: String, trim: true, maxlength: 120 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    state: { type: String, required: true, trim: true, maxlength: 80 },
    postalCode: { type: String, required: true, trim: true, maxlength: 12 },
    country: { type: String, required: true, trim: true, maxlength: 60, default: 'India' },
  },
  accountType: { type: String, enum: ACCOUNT_TYPES, required: true },
  preferredBranch: { type: String, trim: true, maxlength: 120 },
  status: { type: String, enum: ['pending', 'reviewing', 'approved', 'rejected'], default: 'pending', index: true },
  reviewNote: { type: String, trim: true, maxlength: 500 },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: Date,
}, { timestamps: true });

accountApplicationSchema.index({ createdAt: -1 });
module.exports = mongoose.model('AccountApplication', accountApplicationSchema);
