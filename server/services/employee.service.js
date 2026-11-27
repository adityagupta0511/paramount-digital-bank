const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const ApiError = require("../utils/ApiError");
const pick = require("../utils/pick");
const audit = require("./audit.helpers");
const branchService = require("./branch.service");
const { notify, notifyAdmins } = require("./notification.service");
const { createWithCode, generateEmployeeCode } = require("../utils/generators");
const {
  paginate,
  searchRegex,
  str,
  dateRange,
} = require("../utils/pagination");
const { ROLES } = require("../constants/roles");
const { USER_STATUS } = require("../constants/statuses");
const { DEFAULT_EMPLOYEE_PERMISSIONS } = require("../constants/permissions");
const {
  EMPLOYEE_UPDATE_FIELDS,
  PROFILE_FIELDS,
} = require("../validators/user.validator");

const BRANCH_POPULATE = { path: "branch", select: "name code status" };

async function findEmployee(id) {
  const user = await User.findOne({ _id: id, role: ROLES.EMPLOYEE }).populate(
    BRANCH_POPULATE,
  );
  if (!user) throw ApiError.notFound("Employee not found");
  return user;
}

// ---------- admin ----------
async function createEmployee(actor, data, req) {
  if (data.branch) await branchService.getActiveBranch(data.branch);
  const user = await createWithCode(
    User,
    {
      role: ROLES.EMPLOYEE,
      ...pick(data, [
        "fullName",
        "email",
        "username",
        "phone",
        "dateOfBirth",
        "address",
        "designation",
        "branch",
      ]),
      permissions: data.permissions ?? DEFAULT_EMPLOYEE_PERMISSIONS,
      passwordHash: await User.hashPassword(data.password),
      mustChangePassword: true, // employee must choose their own password at first login
      createdBy: actor._id,
    },
    "employeeCode",
    generateEmployeeCode,
  );
  await audit(actor, req, "employee.create", "User", user._id, {
    employeeCode: user.employeeCode,
  });
  await notifyAdmins(
    {
      title: "New employee",
      message: `${user.fullName} was added as an employee.`,
      type: "info",
    },
    actor._id,
  );
  return user.populate(BRANCH_POPULATE);
}

async function listEmployees(_actor, q) {
  const filter = { role: ROLES.EMPLOYEE, ...dateRange(q) };
  if (str(q.status)) filter.status = q.status;
  if (str(q.branch)) filter.branch = q.branch;
  const rx = searchRegex(q.search);
  if (rx)
    filter.$or = [
      { fullName: rx },
      { email: rx },
      { employeeCode: rx },
      { username: rx },
    ];
  return paginate(User, filter, q, {
    sortable: ["fullName", "createdAt", "employeeCode"],
    populate: [BRANCH_POPULATE],
  });
}

const getEmployee = (_actor, { id }) => findEmployee(id);

async function updateEmployee(actor, { id, ...data }, req) {
  const user = await findEmployee(id);
  const changes = pick(data, EMPLOYEE_UPDATE_FIELDS);
  user.set(changes);
  await user.save();
  await audit(actor, req, "employee.update", "User", id, {
    fields: Object.keys(changes),
  });
  return user;
}

async function setEmployeeStatus(actor, { id, status }, req) {
  if (String(actor._id) === String(id))
    throw ApiError.conflict("You cannot change your own status", "SELF_ACTION");
  const user = await findEmployee(id);
  user.status = status;
  if (status === USER_STATUS.INACTIVE) user.tokenVersion += 1; // ends the employee's current sessions
  await user.save();
  await audit(
    actor,
    req,
    `employee.${status === "active" ? "activate" : "deactivate"}`,
    "User",
    id,
  );
  return user;
}

async function assignBranch(actor, { id, branch }, req) {
  const user = await findEmployee(id);
  const target = await branchService.getActiveBranch(branch);
  const previous = user.branch?._id;
  user.branch = target._id;
  await user.save();
  await audit(actor, req, "employee.assign_branch", "User", id, {
    from: previous,
    to: target._id,
  });
  await notify(user._id, {
    title: "Branch assigned",
    message: `You are now assigned to ${target.name}.`,
  });
  return user.populate(BRANCH_POPULATE);
}

async function setPermissions(actor, { id, permissions }, req) {
  if (String(actor._id) === String(id))
    throw ApiError.forbidden(
      "You cannot change your own permissions",
      "SELF_ACTION",
    );
  const user = await findEmployee(id);
  const before = user.permissions;
  user.permissions = permissions; // validated: only real employee permissions, no duplicates
  await user.save();
  await audit(actor, req, "employee.set_permissions", "User", id, {
    before,
    after: permissions,
  });
  await notify(user._id, {
    title: "Permissions updated",
    message: "Your access permissions were changed by an administrator.",
    type: "security",
  });
  return user;
}

async function resetEmployeePassword(actor, { id, newPassword }, req) {
  const user = await User.findOne({ _id: id, role: ROLES.EMPLOYEE }).select(
    "+passwordHash",
  );
  if (!user) throw ApiError.notFound("Employee not found");
  user.passwordHash = await User.hashPassword(newPassword);
  user.tokenVersion += 1;
  user.mustChangePassword = true;
  await require('../models/LoginFailure').deleteMany({ user: user._id });
  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;
  await user.save();
  await audit(actor, req, "employee.reset_password", "User", id);
  await notify(user._id, {
    title: "Password reset",
    message:
      "An administrator reset your password. Change it after you log in.",
    type: "security",
  });
  return { id: user._id };
}

async function employeeActivity(_actor, { id, ...q }) {
  await findEmployee(id);
  const filter = { actor: id, ...dateRange(q) };
  if (str(q.action))
    filter.action = new RegExp(`^${q.action.replace(/[^a-z0-9._]/gi, "")}`);
  return paginate(AuditLog, filter, q, { sortable: ["createdAt"] });
}

// ---------- the employee's own profile ----------
const getMyProfile = (actor) => findEmployee(actor._id);

async function updateMyProfile(actor, data, req) {
  const user = await findEmployee(actor._id);
  const changes = pick(data, PROFILE_FIELDS); // phone + address only. Never role, branch, status or permissions.
  user.set(changes);
  await user.save();
  await audit(actor, req, "employee.update_profile", "User", actor._id, {
    fields: Object.keys(changes),
  });
  return user;
}

module.exports = {
  createEmployee,
  listEmployees,
  getEmployee,
  updateEmployee,
  setEmployeeStatus,
  assignBranch,
  setPermissions,
  resetEmployeePassword,
  employeeActivity,
  getMyProfile,
  updateMyProfile,
};
