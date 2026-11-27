
const router = require("express").Router();

const controller = require("../controllers/contact.controller");
const validate = require("../middlewares/validate.middleware");

const {
  authenticateUser,
} = require("../middlewares/auth.middleware");

const {
  authorizeRole,
  authorizePermission,
} = require("../middlewares/rbac.middleware");

const { onlyFields } = require("../validators/common.validator");

const validator = require("../validators/contact.validator");

const { ROLES } = require("../constants/roles");
const { PERMISSIONS } = require("../constants/permissions");

// ==========================================
// EMPLOYEE CONTACT ENQUIRY ROUTES
// ==========================================

router.use(
  authenticateUser,
  authorizeRole(ROLES.EMPLOYEE),
  authorizePermission(PERMISSIONS.MANAGE_ASSIGNED_CONTACT_ENQUIRIES),
);

// GET ASSIGNED ENQUIRIES
router.get(
  "/",
  validator.enquiryListRules,
  validate,
  controller.listEnquiries,
);

// GET SINGLE ASSIGNED ENQUIRY
router.get(
  "/:id",
  validator.enquiryIdRules,
  validate,
  controller.getEnquiry,
);

// UPDATE ASSIGNED ENQUIRY STATUS
router.patch(
  "/:id/status",
  onlyFields(["status"]),
  validator.enquiryStatusRules,
  validate,
  controller.updateEnquiryStatus,
);

module.exports = router;
