const ApiError = require("../utils/ApiError");
const { ROLES } = require("../constants/roles");
const { getEffectivePermissions } = require("../constants/permissions");

// Allow only the listed roles.   authorizeRole('admin', 'employee')
const authorizeRole =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
    next();
  };

// User must have ALL listed permissions.   authorizePermission('process_deposits')
// Admin permissions are fixed. Employee permissions are set by Admin in the database.
const authorizePermission =
  (...required) =>
  (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    const have = new Set(getEffectivePermissions(req.user));
    if (!required.every((p) => have.has(p)))
      return next(
        ApiError.forbidden(
          "You do not have permission for this action",
          "PERMISSION_DENIED",
        ),
      );
    next();
  };

// User must have AT LEAST ONE of the listed permissions.
const authorizeAnyPermission =
  (...anyOf) =>
  (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    const have = new Set(getEffectivePermissions(req.user));
    if (!anyOf.some((p) => have.has(p)))
      return next(
        ApiError.forbidden(
          "You do not have permission for this action",
          "PERMISSION_DENIED",
        ),
      );
    next();
  };

/**
 * Customers can only open records that belong to them.
 * Returns 404 (not 403) so attackers cannot find out which IDs exist (IDOR protection).
 *
 *   verifyResourceOwnership({ model: BankAccount, ownerField: 'customer' })
 *
 * Admin and employee pass this check. Employees must ALSO use verifyBranchAccess.
 * The loaded record is saved in req.resource so the controller does not load it twice.
 */
const verifyResourceOwnership =
  ({ model, param = "id", ownerField = "customer" }) =>
  async (req, _res, next) => {
    try {
      const doc = await model.findById(req.params[param]);
      if (!doc) throw ApiError.notFound();
      if (req.user.role === ROLES.CUSTOMER) {
        const owner = String(doc[ownerField]?._id || doc[ownerField]);
        if (owner !== String(req.user._id)) throw ApiError.notFound();
      }
      req.resource = doc;
      next();
    } catch (err) {
      next(err.name === "CastError" ? ApiError.notFound() : err);
    }
  };

/**
 * Employees can only touch records of THEIR branch. Admin can touch all.
 * Customers are always refused here (they use verifyResourceOwnership).
 * Uses req.resource if it is already loaded.
 */
const verifyBranchAccess =
  ({ model, param = "id", branchField = "branch" } = {}) =>
  async (req, _res, next) => {
    try {
      if (req.user.role === ROLES.ADMIN) return next();
      if (req.user.role !== ROLES.EMPLOYEE) throw ApiError.forbidden();
      if (!req.user.branch)
        throw ApiError.forbidden(
          "You are not assigned to a branch",
          "NO_BRANCH",
        );

      let doc = req.resource;
      if (!doc) {
        doc = await model.findById(req.params[param]);
        if (!doc) throw ApiError.notFound();
        req.resource = doc;
      }
      const branchId = String(doc[branchField]?._id || doc[branchField]);
      if (branchId !== String(req.user.branch)) throw ApiError.notFound(); // hide records of other branches
      next();
    } catch (err) {
      next(err.name === "CastError" ? ApiError.notFound() : err);
    }
  };

module.exports = {
  authorizeRole,
  authorizePermission,
  authorizeAnyPermission,
  verifyResourceOwnership,
  verifyBranchAccess,
};
