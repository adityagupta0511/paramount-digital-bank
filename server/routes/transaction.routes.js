const router = require("express").Router();
const ctrl = require("../controllers/transaction.controller");
const validate = require("../middlewares/validate.middleware");
const { authenticateUser } = require("../middlewares/auth.middleware");
const {
  authorizeAnyPermission,
  authorizeRole,
  authorizePermission,
} = require("../middlewares/rbac.middleware");
const approvalCtrl = require("../controllers/approval.controller");
const av = require("../validators/approval.validator");
const { onlyFields } = require("../validators/common.validator");
const { ROLES } = require("../constants/roles");
const v = require("../validators/transaction.validator");
const { PERMISSIONS: P } = require("../constants/permissions");

router.use(
  authenticateUser,
  authorizeAnyPermission(P.MANAGE_TRANSACTIONS, P.VIEW_ASSIGNED_TRANSACTIONS),
);

router.get("/", v.listTransactionRules, validate, ctrl.list);
router.get("/:id", v.idRules, validate, ctrl.get);

// Admin only. Creates a reversal REQUEST. Another admin must approve it. The original row is never changed.
router.post(
  "/:id/reverse",
  authorizeRole(ROLES.ADMIN),
  authorizePermission(P.MANAGE_TRANSACTIONS),
  onlyFields(["reason"]),
  av.reverseRules,
  validate,
  approvalCtrl.reverseTransaction,
);

module.exports = router;
