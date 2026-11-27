const { body, query } = require("express-validator");
const c = require("./common.validator");
const { ACCOUNT_TYPES, ACCOUNT_STATUS } = require("../constants/statuses");

const ACCOUNT_CREATE_FIELDS = [
  "customer",
  "type",
  "currency",
  "branch",
  "openingBalance",
];

const createAccountRules = [
  body("customer").isMongoId().withMessage("Choose a valid customer"),
  body("type")
    .isIn(ACCOUNT_TYPES)
    .withMessage(`Account type must be one of: ${ACCOUNT_TYPES.join(", ")}`),
  body("currency").optional().isMongoId().withMessage("Invalid currency"),
  body("branch").optional().isMongoId().withMessage("Invalid branch"),
  c.amountRule("openingBalance", { required: false }),
];

const changeableStatuses = [
  ACCOUNT_STATUS.ACTIVE,
  ACCOUNT_STATUS.FROZEN,
  ACCOUNT_STATUS.INACTIVE,
];
const accountStatusRules = [
  c.mongoIdParam(),
  body("status")
    .isIn(changeableStatuses)
    .withMessage(`Status must be one of: ${changeableStatuses.join(", ")}`),
  body("reason").optional().isString().trim().isLength({ max: 200 }),
  body("reason")
    .if(body("status").not().equals(ACCOUNT_STATUS.ACTIVE))
    .isString()
    .withMessage("A reason is required to freeze or deactivate")
    .bail()
    .trim()
    .isLength({ min: 3 })
    .withMessage("A reason is required to freeze or deactivate"),
];

const listAccountRules = [
  ...c.listRules,
  c.queryEnum("status", Object.values(ACCOUNT_STATUS)),
  c.queryEnum("type", ACCOUNT_TYPES),
  c.queryMongoId("branch"),
  c.queryMongoId("customer"),
  c.queryMongoId("currency"),
];

const idRules = [c.mongoIdParam()];

module.exports = {
  ACCOUNT_CREATE_FIELDS,
  createAccountRules,
  accountStatusRules,
  listAccountRules,
  idRules,
};
