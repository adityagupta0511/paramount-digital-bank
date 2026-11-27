const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const {
  setAuthCookie,
  clearAuthCookie,
  issueCsrfToken,
} = require("../utils/tokens");
const authService = require("../services/auth.service");
const { logAudit } = require("../services/audit.service");
const LoginActivity = require("../models/LoginActivity");
const { ROLES } = require("../constants/roles");

const DASHBOARD_PATH = {
  [ROLES.ADMIN]: "/admin",
  [ROLES.EMPLOYEE]: "/employee",
  [ROLES.CUSTOMER]: "/customer",
};

exports.getCsrfToken = (_req, res) =>
  success(res, { csrfToken: issueCsrfToken(res) });

exports.login = asyncHandler(async (req, res) => {
  const { user, token } = await authService.login(req.body, req);
  setAuthCookie(res, token);
  success(
    res,
    { user, redirectTo: DASHBOARD_PATH[user.role] },
    "Login successful",
  );
});

exports.logout = asyncHandler(async (req, res) => {
  await logAudit({
    actor: req.user,
    action: "auth.logout",
    entityType: "User",
    entityId: req.user._id,
    req,
  });
  clearAuthCookie(res);
  success(res, null, "Logged out");
});

exports.me = (req, res) =>
  success(res, { user: authService.toSafeUser(req.user) });

exports.forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.body.email, req);
  success(
    res,
    null,
    "If this email is registered, a reset link has been sent.",
  );
});

exports.resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body, req);

  success(res, null, "Password reset. You can log in now.");
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { user, token } = await authService.changePassword(
    req.user._id,
    req.body,
    req,
  );
  setAuthCookie(res, token);
  success(res, { user }, "Password changed");
});

exports.loginActivity = asyncHandler(async (req, res) => {
  const items = await LoginActivity.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(20)
    .select("success reason ip userAgent createdAt");
  success(res, items);
});
