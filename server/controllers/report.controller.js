const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { make } = require("../utils/controllerFactory");
const reports = require("../services/report.service");
const { adminDashboard } = require("../services/adminDashboard.service");
const { logAudit } = require("../services/audit.service");
const { sendFile } = require("./document.controller");

exports.run = asyncHandler(async (req, res) => {
  const r = await reports.runReport(req.user, req.valid);
  // exports contain customer data: record who downloaded what
  if (r.format !== "json")
    await logAudit({
      actor: req.user,
      action: "report.export",
      entityType: "Report",
      entityId: req.valid.kind,
      metadata: { format: r.format },
      req,
    });
  if (r.format === "csv")
    return sendFile(
      res,
      Buffer.from(r.body, "utf8"),
      "text/csv; charset=utf-8",
      r.filename,
    );
  if (r.format === "pdf")
    return sendFile(res, r.body, "application/pdf", r.filename);
  const { meta, ...data } = r.body;
  return success(res, data, "Report loaded", 200, meta);
});

exports.dashboard = make(adminDashboard, "Dashboard loaded");
