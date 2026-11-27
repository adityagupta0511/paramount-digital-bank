const router = require("express").Router();
const ctrl = require("../controllers/employee.controller");
const validate = require("../middlewares/validate.middleware");
const { authenticateUser } = require("../middlewares/auth.middleware");
const {
  authorizeRole,
  authorizePermission,
} = require("../middlewares/rbac.middleware");
const { onlyFields } = require("../validators/common.validator");
const v = require("../validators/user.validator");
const { ROLES } = require("../constants/roles");
const { PERMISSIONS } = require("../constants/permissions");

router.use(authenticateUser);

// ----- the logged-in employee (own data only) -----
router.get("/me", authorizeRole(ROLES.EMPLOYEE), validate, ctrl.myProfile);

router.patch(
  "/me",
  authorizeRole(ROLES.EMPLOYEE),
  onlyFields(v.PROFILE_FIELDS),
  v.updateProfileRules,
  validate,
  ctrl.updateMyProfile,
);
router.get(
  "/me/dashboard",
  authorizeRole(ROLES.EMPLOYEE),
  validate,
  ctrl.myDashboard,
);

// ----- employee contact enquiries -----
router.use(
  "/contact-enquiries",
  require("./employeeContact.routes"),
);

// ----- admin only -----
router.use(
  authorizeRole(ROLES.ADMIN),
  authorizePermission(PERMISSIONS.MANAGE_EMPLOYEES),
);

router.post(
  "/",
  onlyFields(v.EMPLOYEE_CREATE_FIELDS),
  v.createEmployeeRules,
  validate,
  ctrl.create,
);
router.get("/", v.listEmployeeRules, validate, ctrl.list);
router.get("/:id", v.statusRules.slice(0, 1), validate, ctrl.get);
router.patch(
  "/:id",
  onlyFields(v.EMPLOYEE_UPDATE_FIELDS),
  v.updateEmployeeRules,
  validate,
  ctrl.update,
);
router.patch(
  "/:id/status",
  onlyFields(["status"]),
  v.statusRules,
  validate,
  ctrl.setStatus,
);
router.patch(
  "/:id/branch",
  onlyFields(["branch"]),
  v.assignBranchRules,
  validate,
  ctrl.assignBranch,
);
router.put(
  "/:id/permissions",
  onlyFields(["permissions"]),
  v.permissionsRules,
  validate,
  ctrl.setPermissions,
);
router.post(
  "/:id/reset-password",
  onlyFields(["newPassword"]),
  v.resetPasswordRules,
  validate,
  ctrl.resetPassword,
);
router.get("/:id/activity", v.activityRules, validate, ctrl.activity);

module.exports = router;
