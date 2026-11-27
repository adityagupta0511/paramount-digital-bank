
const mongoose = require("mongoose");

const contactEnquirySchema = new mongoose.Schema(
  {
    // Customer reference is optional because visitors
    // can also submit enquiries without logging in.
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },

    // Admin can assign an enquiry to an employee.
    assignedEmployee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    status: {
      type: String,
      enum: ["new", "in_progress", "resolved", "closed"],
      default: "new",
      index: true,
    },

    // Track the source of the enquiry.
    source: {
      type: String,
      enum: ["website", "customer_portal"],
      default: "website",
      index: true,
    },

    resolvedAt: {
      type: Date,
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Useful indexes for Admin, Employee and Customer queries.
contactEnquirySchema.index({ createdAt: -1 });
contactEnquirySchema.index({ customer: 1, createdAt: -1 });
contactEnquirySchema.index({ assignedEmployee: 1, status: 1, createdAt: -1 });
contactEnquirySchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("ContactEnquiry", contactEnquirySchema);
