const router = require("express").Router();
const ctrl = require("../controllers/settings.controller");
const validate = require("../middlewares/validate.middleware");
const { authenticateUser } = require("../middlewares/auth.middleware");
const {
  authorizeRole,
  authorizePermission,
} = require("../middlewares/rbac.middleware");
const {
  onlyFields,
  listRules,
  dateRangeRules,
  queryMongoId,
} = require("../validators/common.validator");
const { query } = require("express-validator");
const v = require("../validators/settings.validator");
const reportCtrl = require("../controllers/report.controller");
const { ROLES } = require("../constants/roles");
const { PERMISSIONS } = require("../constants/permissions");

router.use(authenticateUser, authorizeRole(ROLES.ADMIN));

// Dashboard numbers need the view_reports permission.
router.get(
  "/dashboard",
  authorizePermission(PERMISSIONS.VIEW_REPORTS),
  validate,
  reportCtrl.dashboard,
);

// Admin Contact Enquiry Routes
router.use(
  "/contact-enquiries",
  require("./adminContact.routes"),
);

router.use(
  "/account-applications",
  require("./adminAccountApplications.routes"),
);

router.use(authorizePermission(PERMISSIONS.MANAGE_SETTINGS));

router.get("/settings", validate, ctrl.get);
router.patch(
  "/settings",
  onlyFields(v.SETTINGS_FIELDS),
  v.updateSettingsRules,
  validate,
  ctrl.update,
);
router.get(
  "/audit-logs",
  listRules,
  dateRangeRules,
  queryMongoId("actor"),
  query("action").optional().isString().isLength({ max: 60 }),
  validate,
  ctrl.auditLogs,
);

module.exports = router;
