const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const { env } = require("../config/env");
const { ROLE_LIST } = require("../constants/roles");
const { USER_STATUS } = require("../constants/statuses");

// One identity model for Admin, Employee and Customer.
// Credentials live in ONE place. Role-specific fields are optional.
const userSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ROLE_LIST, required: true, index: true },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    username: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
    },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true },
    dateOfBirth: { type: Date },
    address: {
      line1: String,
      line2: String,
      city: String,
      state: String,
      postalCode: String,
      country: String,
    },
    status: {
      type: String,
      enum: Object.values(USER_STATUS),
      default: USER_STATUS.ACTIVE,
      index: true,
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      index: true,
    },

    // Employee fields
    employeeCode: { type: String, unique: true, sparse: true },
    designation: { type: String, trim: true },
    permissions: { type: [String], default: [] }, // set only by Admin

    // Customer fields
    customerNumber: { type: String, unique: true, sparse: true },
    assignedEmployee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },

    // Security fields
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date },
    lastLoginAt: { type: Date },
    tokenVersion: { type: Number, default: 0 }, // +1 = every old login token stops working
    mustChangePassword: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

userSchema.index({ role: 1, branch: 1, status: 1 });
userSchema.index({ fullName: "text", email: "text" });

userSchema.statics.hashPassword = (plain) =>
  bcrypt.hash(plain, env.bcryptRounds);
userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

// Never leak sensitive fields in JSON, even by mistake.
userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.failedLoginAttempts;
    delete ret.lockUntil;
    delete ret.tokenVersion;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);
