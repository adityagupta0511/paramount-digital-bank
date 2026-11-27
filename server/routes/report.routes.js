const router = require("express").Router();
const ctrl = require("../controllers/report.controller");
const validate = require("../middlewares/validate.middleware");
const { authenticateUser } = require("../middlewares/auth.middleware");
const {
  authorizeRole,
  authorizePermission,
} = require("../middlewares/rbac.middleware");
const v = require("../validators/report.validator");
const { ROLES } = require("../constants/roles");
const { PERMISSIONS } = require("../constants/permissions");

// Reports hold bank-wide and customer data: admin only.
router.use(
  authenticateUser,
  authorizeRole(ROLES.ADMIN),
  authorizePermission(PERMISSIONS.VIEW_REPORTS),
);
router.get("/:kind", v.reportRules, validate, ctrl.run);

module.exports = router;
