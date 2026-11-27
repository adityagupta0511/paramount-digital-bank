const router = require("express").Router();
const ctrl = require("../controllers/transfer.controller");
const approvalCtrl = require("../controllers/approval.controller");
const validate = require("../middlewares/validate.middleware");
const { authenticateUser } = require("../middlewares/auth.middleware");
const {
  authorizeRole,
  authorizePermission,
  authorizeAnyPermission,
} = require("../middlewares/rbac.middleware");
const { sensitiveLimiter } = require("../middlewares/rateLimit.middleware");
const { onlyFields } = require("../validators/common.validator");
const v = require("../validators/transfer.validator");
const av = require("../validators/approval.validator");
const { ROLES } = require("../constants/roles");
const { PERMISSIONS: P } = require("../constants/permissions");

router.use(authenticateUser);

// Only a customer can send money, and only from his own accounts.
router.post(
  "/",
  authorizeRole(ROLES.CUSTOMER),
  authorizePermission(P.TRANSFER_OWN_FUNDS),
  sensitiveLimiter,
  onlyFields(v.TRANSFER_FIELDS),
  v.createTransferRules,
  validate,
  ctrl.create,
);

// Customer: own transfers (sent + received). Employee: own branch. Admin: all.
const reader = authorizeAnyPermission(
  P.VIEW_OWN_TRANSACTIONS,
  P.MANAGE_TRANSACTIONS,
  P.VIEW_ASSIGNED_TRANSACTIONS,
);
router.get("/", reader, v.listTransferRules, validate, ctrl.list);
router.get("/:id", reader, v.idRules, validate, ctrl.get);

// Admin only. Creates a reversal REQUEST that another admin must approve.
router.post(
  "/:id/reverse",
  authorizeRole(ROLES.ADMIN),
  authorizePermission(P.MANAGE_TRANSACTIONS),
  onlyFields(["reason"]),
  av.reverseRules,
  validate,
  approvalCtrl.reverseTransfer,
);

module.exports = router;
