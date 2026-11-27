const { body } = require("express-validator");
const c = require("./common.validator");
const { query } = require("express-validator");

const accountNumberRule = body("accountNumber")
  .isString()
  .withMessage("Account number is required")
  .bail()
  .trim()
  .matches(/^\d{12}$/)
  .withMessage("Account number must be 12 digits");
const nickname = (required) =>
  (required ? body("nickname") : body("nickname").optional())
    .isString()
    .bail()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage("Nickname must be 1-50 characters");

module.exports = {
  BENEFICIARY_ADD_FIELDS: ["accountNumber", "nickname", "password"],
  verifyRules: [accountNumberRule],
  addRules: [
    accountNumberRule,
    nickname(false),
    body("password")
      .isString()
      .withMessage("Enter your password to confirm")
      .bail()
      .isLength({ min: 1, max: 128 }),
  ],
  updateRules: [c.mongoIdParam(), nickname(true)],
  idRules: [c.mongoIdParam()],
  listRules: [...c.listRules, c.queryEnum("status", ["active", "inactive"])],
};
