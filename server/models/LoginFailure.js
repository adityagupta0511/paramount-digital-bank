const mongoose = require("mongoose");

// Failed logins counted per ACCOUNT + IP ADDRESS.
// Why: if only the account were counted, anyone could lock a customer out by typing wrong passwords.
// Now the attacker's own IP gets blocked, and the real owner can still sign in from another IP.
const loginFailureSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    ip: { type: String, required: true },
    count: { type: Number, default: 0 },
    lockUntil: { type: Date },
    expireAt: { type: Date, required: true, index: { expires: 0 } }, // MongoDB removes old records by itself
  },
  { timestamps: true },
);
loginFailureSchema.index({ user: 1, ip: 1 }, { unique: true });

module.exports = mongoose.model("LoginFailure", loginFailureSchema);
