const router = require("express").Router();
const ctrl = require("../controllers/currency.controller");
const validate = require("../middlewares/validate.middleware");
const { authenticateUser } = require("../middlewares/auth.middleware");
const {
  authorizeRole,
  authorizePermission,
} = require("../middlewares/rbac.middleware");
const { onlyFields } = require("../validators/common.validator");
const v = require("../validators/currency.validator");
const { ROLES } = require("../constants/roles");
const { PERMISSIONS } = require("../constants/permissions");

router.use(authenticateUser);

// Any logged-in user may read currencies (forms need them). Only admin may change them.
router.get("/", v.listCurrencyRules, validate, ctrl.list);
router.get("/:id", v.idRules, validate, ctrl.get);

router.use(
  authorizeRole(ROLES.ADMIN),
  authorizePermission(PERMISSIONS.MANAGE_CURRENCIES),
);
router.post(
  "/",
  onlyFields(v.CURRENCY_FIELDS),
  v.createCurrencyRules,
  validate,
  ctrl.create,
);
router.patch(
  "/:id",
  onlyFields(v.CURRENCY_FIELDS),
  v.updateCurrencyRules,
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
router.put("/:id/default", v.idRules, validate, ctrl.setDefault);

module.exports = router;
