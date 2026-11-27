const router = require("express").Router();
const ctrl = require("../controllers/beneficiary.controller");
const validate = require("../middlewares/validate.middleware");
const { authenticateUser } = require("../middlewares/auth.middleware");
const {
  authorizeRole,
  authorizePermission,
} = require("../middlewares/rbac.middleware");
const { sensitiveLimiter } = require("../middlewares/rateLimit.middleware");
const { onlyFields } = require("../validators/common.validator");
const v = require("../validators/beneficiary.validator");
const { ROLES } = require("../constants/roles");
const { PERMISSIONS: P } = require("../constants/permissions");

// Customers only, and only their own beneficiaries.
router.use(
  authenticateUser,
  authorizeRole(ROLES.CUSTOMER),
  authorizePermission(P.TRANSFER_OWN_FUNDS),
);

router.post(
  "/verify",
  sensitiveLimiter,
  onlyFields(["accountNumber"]),
  v.verifyRules,
  validate,
  ctrl.verify,
);
router.post(
  "/",
  sensitiveLimiter,
  onlyFields(v.BENEFICIARY_ADD_FIELDS),
  v.addRules,
  validate,
  ctrl.add,
);
router.get("/", v.listRules, validate, ctrl.list);
router.get("/:id", v.idRules, validate, ctrl.get);
router.patch(
  "/:id",
  onlyFields(["nickname"]),
  v.updateRules,
  validate,
  ctrl.update,
);
router.delete("/:id", v.idRules, validate, ctrl.remove);

module.exports = router;
