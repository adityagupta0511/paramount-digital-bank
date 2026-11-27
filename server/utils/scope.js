const ApiError = require("./ApiError");
const { ROLES } = require("../constants/roles");

// The branch filter an actor is allowed to see. Admin = everything. Employee = own branch only.
function branchScope(actor) {
  if (actor.role === ROLES.ADMIN) return {};
  if (actor.role === ROLES.EMPLOYEE) {
    if (!actor.branch)
      throw ApiError.forbidden("You are not assigned to a branch", "NO_BRANCH");
    return { branch: actor.branch };
  }
  throw ApiError.forbidden();
}

// Employees can only touch records of their own branch. Wrong branch = 404 (hides that the record exists).
function assertBranchAccess(actor, record) {
  if (actor.role === ROLES.ADMIN) return;
  if (actor.role !== ROLES.EMPLOYEE || !actor.branch)
    throw ApiError.forbidden();
  const branchId = String(record.branch?._id || record.branch);
  if (branchId !== String(actor.branch)) throw ApiError.notFound();
}

module.exports = { branchScope, assertBranchAccess };
