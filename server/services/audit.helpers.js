// Small helper so services do not repeat the audit call shape.
const { logAudit } = require("./audit.service");
module.exports = (actor, req, action, entityType, entityId, metadata) =>
  logAudit({ actor, action, entityType, entityId, metadata, req });
