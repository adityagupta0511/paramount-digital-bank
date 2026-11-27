const { param, query } = require("express-validator");
const c = require("./common.validator");
const { KINDS } = require("../services/report.service");
const {
  TRANSACTION_TYPE,
  TRANSACTION_STATUS,
  ACCOUNT_STATUS,
  ACCOUNT_TYPES,
} = require("../constants/statuses");

// "status" and "type" mean different things per report, so the allowed values are the union.
const STATUS = [
  ...new Set([
    ...Object.values(TRANSACTION_STATUS),
    ...Object.values(ACCOUNT_STATUS),
    "active",
    "inactive",
    "reversed",
  ]),
];
const TYPE = [
  ...new Set([...Object.values(TRANSACTION_TYPE), ...ACCOUNT_TYPES]),
];

module.exports = {
  reportRules: [
    param("kind")
      .isIn(KINDS)
      .withMessage(`Report must be one of: ${KINDS.join(", ")}`),
    // same as the normal list rules, but a report page may hold up to 500 rows
    query("page")
      .optional()
      .isInt({ min: 1, max: 100000 })
      .withMessage("Invalid page")
      .toInt(),
    query("limit")
      .optional()
      .isInt({ min: 1, max: 500 })
      .withMessage("Limit must be 1-500")
      .toInt(),
    ...c.dateRangeRules,
    c.queryMongoId("branch"),
    c.queryEnum("status", STATUS),
    c.queryEnum("type", TYPE),
    c.queryEnum("format", ["json", "csv", "pdf"]),
  ],
  dashboardRules: [query("x").optional()],
};
