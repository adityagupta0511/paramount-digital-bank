const router = require("express").Router();
const ctrl = require("../controllers/auth.controller");
const validate = require("../middlewares/validate.middleware");
const { authenticateUser } = require("../middlewares/auth.middleware");
const { authLimiter } = require("../middlewares/rateLimit.middleware");
const v = require("../validators/auth.validator");

router.get("/csrf", ctrl.getCsrfToken);
router.post("/login", authLimiter, v.loginRules, validate, ctrl.login);
router.post(
  "/forgot-password",
  authLimiter,
  v.forgotPasswordRules,
  validate,
  ctrl.forgotPassword,
);
router.post(
  "/reset-password",
  authLimiter,
  v.resetPasswordRules,
  validate,
  ctrl.resetPassword,
);

router.post("/logout", authenticateUser, ctrl.logout);
router.get("/me", authenticateUser, ctrl.me);
router.get("/login-activity", authenticateUser, ctrl.loginActivity);
router.post(
  "/change-password",
  authenticateUser,
  v.changePasswordRules,
  validate,
  ctrl.changePassword,
);

module.exports = router;
