const AuditLog = require("../models/AuditLog");

// Records who did what. Never throws: a logging problem must not stop a banking action.
async function logAudit({
  actor,
  actorRole,
  action,
  entityType,
  entityId,
  metadata,
  req,
}) {
  try {
    await AuditLog.create({
      actor: actor?._id || actor,
      actorRole: actorRole || actor?.role,
      action,
      entityType,
      entityId: entityId ? String(entityId) : undefined,
      metadata,
      ip: req?.ip,
      userAgent: req?.get?.("user-agent"),
    });
  } catch (err) {
    console.error("Audit log failed:", err.message);
  }
}

const { paginate, str, dateRange } = require("../utils/pagination");

async function listAuditLogs(_actor, q) {
  const filter = { ...dateRange(q) };
  if (str(q.actor)) filter.actor = q.actor;
  if (str(q.action))
    filter.action = new RegExp(`^${q.action.replace(/[^a-z0-9._]/gi, "")}`);
  return paginate(AuditLog, filter, q, {
    sortable: ["createdAt"],
    populate: [{ path: "actor", select: "fullName role email" }],
  });
}

module.exports = { logAudit, listAuditLogs };
