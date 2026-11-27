const { body, query } = require("express-validator");
const { newPassword } = require("./auth.validator");
const c = require("./common.validator");
const { ROLE_PERMISSIONS } = require("../constants/permissions");
const { ROLES } = require("../constants/roles");
const { USER_STATUS } = require("../constants/statuses");

const EMPLOYEE_PERMS = ROLE_PERMISSIONS[ROLES.EMPLOYEE];

const nameRule = (required) => {
  const ch = body("fullName");
  return (required ? ch : ch.optional())
    .isString()
    .withMessage("Full name is required")
    .bail()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage("Full name must be 2-120 characters");
};
const emailRule = (required) => {
  const ch = body("email");
  return (required ? ch : ch.optional())
    .isString()
    .withMessage("Email is required")
    .bail()
    .trim()
    .isEmail()
    .withMessage("Enter a valid email")
    .toLowerCase();
};
const usernameRule = () =>
  body("username")
    .optional()
    .isString()
    .bail()
    .trim()
    .toLowerCase()
    .matches(/^[a-z0-9_]{3,30}$/)
    .withMessage("Username: 3-30 letters, numbers or underscore");
const optionalMongoId = (field) =>
  body(field).optional().isMongoId().withMessage(`Invalid ${field}`);
const permissionsRule = (required) => {
  const ch = body("permissions");
  return (required ? ch : ch.optional())
    .isArray({ max: 20 })
    .withMessage("Permissions must be a list")
    .bail()
    .custom((arr) => arr.every((p) => EMPLOYEE_PERMS.includes(p)))
    .withMessage("One or more permissions are not valid for employees")
    .customSanitizer((arr) => [...new Set(arr)]);
};

// ---------- employees (admin) ----------
const EMPLOYEE_CREATE_FIELDS = [
  "fullName",
  "email",
  "username",
  "password",
  "phone",
  "dateOfBirth",
  "address",
  "designation",
  "branch",
  "permissions",
];
const createEmployeeRules = [
  nameRule(true),
  emailRule(true),
  usernameRule(),
  newPassword("password"),
  c.phoneRule(false),
  c.adultDobRule(false),
  c.addressRule(),
  body("designation").optional().isString().trim().isLength({ max: 80 }),
  optionalMongoId("branch"),
  permissionsRule(false),
];

const EMPLOYEE_UPDATE_FIELDS = [
  "fullName",
  "email",
  "username",
  "phone",
  "dateOfBirth",
  "address",
  "designation",
];
const updateEmployeeRules = [
  c.mongoIdParam(),
  nameRule(false),
  emailRule(false),
  usernameRule(),
  c.phoneRule(false),
  c.adultDobRule(false),
  c.addressRule(),
  body("designation").optional().isString().trim().isLength({ max: 80 }),
];

const statusRules = [
  c.mongoIdParam(),
  body("status")
    .isIn(Object.values(USER_STATUS))
    .withMessage("Status must be active or inactive"),
];
const assignBranchRules = [
  c.mongoIdParam(),
  body("branch").isMongoId().withMessage("Choose a valid branch"),
];
const permissionsRules = [c.mongoIdParam(), permissionsRule(true)];
const resetPasswordRules = [c.mongoIdParam(), newPassword("newPassword")];

const listEmployeeRules = [
  ...c.listRules,
  ...c.dateRangeRules,
  c.queryEnum("status", Object.values(USER_STATUS)),
  c.queryMongoId("branch"),
];
const activityRules = [
  c.mongoIdParam(),
  ...c.listRules,
  ...c.dateRangeRules,
  query("action").optional().isString().isLength({ max: 60 }),
];

// ---------- customers ----------
const CUSTOMER_CREATE_FIELDS = [
  "fullName",
  "email",
  "username",
  "password",
  "phone",
  "dateOfBirth",
  "address",
  "branch",
  "assignedEmployee",
];
const registerCustomerRules = [
  nameRule(true),
  emailRule(true),
  usernameRule(),
  newPassword("password"),
  c.phoneRule(true),
  c.adultDobRule(true),
  c.addressRule(),
  optionalMongoId("branch"),
  optionalMongoId("assignedEmployee"),
];

const CUSTOMER_UPDATE_ADMIN = [
  "fullName",
  "email",
  "username",
  "phone",
  "dateOfBirth",
  "address",
  "branch",
  "assignedEmployee",
];
const CUSTOMER_UPDATE_EMPLOYEE = ["phone", "address"];
const updateCustomerRules = [
  c.mongoIdParam(),
  nameRule(false),
  emailRule(false),
  usernameRule(),
  c.phoneRule(false),
  c.adultDobRule(false),
  c.addressRule(),
  optionalMongoId("branch"),
  optionalMongoId("assignedEmployee"),
];

const listCustomerRules = [
  ...c.listRules,
  c.queryEnum("status", Object.values(USER_STATUS)),
  c.queryMongoId("branch"),
  c.queryMongoId("assignedEmployee"),
  query("assignedToMe").optional().isBoolean().toBoolean(),
];

// ---------- own profile ----------
const PROFILE_FIELDS = ["phone", "address"];
const updateProfileRules = [c.phoneRule(false), c.addressRule()];

module.exports = {
  EMPLOYEE_CREATE_FIELDS,
  EMPLOYEE_UPDATE_FIELDS,
  CUSTOMER_CREATE_FIELDS,
  CUSTOMER_UPDATE_ADMIN,
  CUSTOMER_UPDATE_EMPLOYEE,
  PROFILE_FIELDS,
  createEmployeeRules,
  updateEmployeeRules,
  statusRules,
  assignBranchRules,
  permissionsRules,
  resetPasswordRules,
  listEmployeeRules,
  activityRules,
  registerCustomerRules,
  updateCustomerRules,
  listCustomerRules,
  updateProfileRules,
};
