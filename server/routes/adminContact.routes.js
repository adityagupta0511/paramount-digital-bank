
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
// ADMIN CONTACT ENQUIRY ROUTES
// ==========================================

router.use(
  authenticateUser,
  authorizeRole(ROLES.ADMIN),
  authorizePermission(PERMISSIONS.MANAGE_CONTACT_ENQUIRIES),
);

// GET ALL ENQUIRIES
router.get(
  "/",
  validator.enquiryListRules,
  validate,
  controller.listEnquiries,
);

// GET SINGLE ENQUIRY
router.get(
  "/:id",
  validator.enquiryIdRules,
  validate,
  controller.getEnquiry,
);

// ASSIGN ENQUIRY TO EMPLOYEE
router.patch(
  "/:id/assign",
  onlyFields(["employeeId"]),
  validator.assignEnquiryRules,
  validate,
  controller.assignEnquiry,
);

// UPDATE ENQUIRY STATUS
router.patch(
  "/:id/status",
  onlyFields(["status"]),
  validator.enquiryStatusRules,
  validate,
  controller.updateEnquiryStatus,
);

module.exports = router;
