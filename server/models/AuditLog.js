const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    actorRole: String,
    action: { type: String, required: true, index: true }, // e.g. "auth.login", "account.freeze"
    entityType: String,
    entityId: String,
    metadata: mongoose.Schema.Types.Mixed, // never store passwords or tokens here
    ip: String,
    userAgent: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

auditLogSchema.index({ createdAt: -1 });

// Audit logs are append-only.
[
  "updateOne",
  "updateMany",
  "findOneAndUpdate",
  "deleteOne",
  "deleteMany",
  "findOneAndDelete",
].forEach((op) => {
  auditLogSchema.pre(op, function () {
    throw new Error("Audit logs cannot be changed or deleted.");
  });
});

module.exports = mongoose.model("AuditLog", auditLogSchema);
