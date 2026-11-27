const router = require("express").Router();
const ctrl = require("../controllers/customer.controller");
const validate = require("../middlewares/validate.middleware");
const BankAccount = require("../models/BankAccount");
const { authenticateUser } = require("../middlewares/auth.middleware");
const {
  authorizeRole,
  authorizePermission,
  authorizeAnyPermission,
  verifyResourceOwnership,
} = require("../middlewares/rbac.middleware");
const { onlyFields, mongoIdParam } = require("../validators/common.validator");
const v = require("../validators/user.validator");
const tv = require("../validators/transaction.validator");
const av = require("../validators/account.validator");
const { ROLES } = require("../constants/roles");
const { PERMISSIONS: P } = require("../constants/permissions");

router.use(authenticateUser);

// ===== the logged-in CUSTOMER (own data only) =====
const customerOnly = authorizeRole(ROLES.CUSTOMER);
router.get(
  "/me/dashboard",
  customerOnly,
  authorizePermission(P.VIEW_OWN_ACCOUNT),
  validate,
  ctrl.myDashboard,
);
router.get(
  "/me",
  customerOnly,
  authorizePermission(P.MANAGE_OWN_PROFILE),
  validate,
  ctrl.myProfile,
);
router.patch(
  "/me",
  customerOnly,
  authorizePermission(P.MANAGE_OWN_PROFILE),
  onlyFields(v.PROFILE_FIELDS),
  v.updateProfileRules,
  validate,
  ctrl.updateMyProfile,
);

router.get(
  "/me/accounts",
  customerOnly,
  authorizePermission(P.VIEW_OWN_ACCOUNT),
  av.listAccountRules.slice(0, 5),
  validate,
  ctrl.myAccounts,
);
router.get(
  "/me/accounts/:id",
  customerOnly,
  authorizePermission(P.VIEW_OWN_ACCOUNT),
  mongoIdParam(),
  validate,
  verifyResourceOwnership({ model: BankAccount, ownerField: "customer" }),
  ctrl.myAccount,
);
router.get(
  "/me/accounts/:id/balance",
  customerOnly,
  authorizePermission(P.VIEW_OWN_ACCOUNT),
  mongoIdParam(),
  validate,
  verifyResourceOwnership({ model: BankAccount, ownerField: "customer" }),
  ctrl.myBalance,
);

router.get(
  "/me/transactions",
  customerOnly,
  authorizePermission(P.VIEW_OWN_TRANSACTIONS),
  tv.listTransactionRules,
  validate,
  ctrl.myTransactions,
);
router.get(
  "/me/transactions/:id",
  customerOnly,
  authorizePermission(P.VIEW_OWN_TRANSACTIONS),
  tv.idRules,
  validate,
  ctrl.myTransaction,
);

// ===== CUSTOMER CONTACT ENQUIRIES =====
router.use(
  "/contact-enquiries",
  require("./customerContact.routes"),
);

// ===== STAFF: admin (manage_customers) or employee (manage_assigned_customers) =====
const staff = authorizeAnyPermission(
  P.MANAGE_CUSTOMERS,
  P.MANAGE_ASSIGNED_CUSTOMERS,
);
const createFields = (req) =>
  req.user.role === ROLES.ADMIN
    ? v.CUSTOMER_CREATE_FIELDS
    : v.CUSTOMER_CREATE_FIELDS.filter(
        (f) => !["branch", "assignedEmployee"].includes(f),
      );
const updateFields = (req) =>
  req.user.role === ROLES.ADMIN
    ? v.CUSTOMER_UPDATE_ADMIN
    : v.CUSTOMER_UPDATE_EMPLOYEE;

router.post(
  "/",
  staff,
  onlyFields(createFields),
  v.registerCustomerRules,
  validate,
  ctrl.register,
);
router.get("/", staff, v.listCustomerRules, validate, ctrl.list);
router.get("/:id", staff, mongoIdParam(), validate, ctrl.get);
router.patch(
  "/:id",
  staff,
  onlyFields(updateFields),
  v.updateCustomerRules,
  validate,
  ctrl.update,
);
router.patch(
  "/:id/status",
  authorizeRole(ROLES.ADMIN),
  authorizePermission(P.MANAGE_CUSTOMERS),
  onlyFields(["status"]),
  v.statusRules,
  validate,
  ctrl.setStatus,
);
router.get(
  "/:id/accounts",
  staff,
  av.idRules,
  av.listAccountRules,
  validate,
  ctrl.accounts,
);
router.get(
  "/:id/transactions",
  authorizeAnyPermission(P.MANAGE_TRANSACTIONS, P.VIEW_ASSIGNED_TRANSACTIONS),
  tv.accountTxnRules,
  validate,
  ctrl.transactions,
);

module.exports = router;
