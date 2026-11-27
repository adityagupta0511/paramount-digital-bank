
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

const validator = require("../validators/contact.validator");

const { ROLES } = require("../constants/roles");
const { PERMISSIONS } = require("../constants/permissions");

// ==========================================
// CUSTOMER CONTACT ENQUIRY ROUTES
// ==========================================

router.use(
  authenticateUser,
  authorizeRole(ROLES.CUSTOMER),
  authorizePermission(PERMISSIONS.VIEW_OWN_CONTACT_ENQUIRIES),
);

// CREATE CUSTOMER ENQUIRY
router.post(
  "/",
  validator.createEnquiryRules,
  validate,
  controller.createEnquiry,
);

// GET CUSTOMER'S OWN ENQUIRIES
router.get(
  "/",
  validator.enquiryListRules,
  validate,
  controller.listEnquiries,
);

// GET SINGLE OWN ENQUIRY
router.get(
  "/:id",
  validator.enquiryIdRules,
  validate,
  controller.getEnquiry,
);

module.exports = router;
