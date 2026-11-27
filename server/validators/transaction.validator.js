const { body, header, query } = require("express-validator");
const c = require("./common.validator");
const {
  TRANSACTION_TYPE,
  TRANSACTION_STATUS,
} = require("../constants/statuses");

const MONEY_FIELDS = ["account", "amount", "description"];

const idempotencyRule = header("idempotency-key")
  .isString()
  .withMessage("Idempotency-Key header is required")
  .bail()
  .matches(/^[A-Za-z0-9_-]{8,100}$/)
  .withMessage(
    "Idempotency-Key must be 8-100 letters, numbers, dash or underscore",
  );

const moneyRules = [
  idempotencyRule,
  body("account").isMongoId().withMessage("Choose a valid account"),
  c.amountRule("amount"),
  body("description")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 200 })
    .withMessage("Description is too long"),
];

const listTransactionRules = [
  ...c.listRules,
  ...c.dateRangeRules,
  c.queryEnum("type", Object.values(TRANSACTION_TYPE)),
  c.queryEnum("direction", ["credit", "debit"]),
  c.queryEnum("status", Object.values(TRANSACTION_STATUS)),
  c.queryMongoId("account"),
  c.queryMongoId("customer"),
  c.queryMongoId("branch"),
];

const idRules = [c.mongoIdParam()];
const accountTxnRules = [c.mongoIdParam(), ...listTransactionRules];

module.exports = {
  MONEY_FIELDS,
  moneyRules,
  listTransactionRules,
  idRules,
  accountTxnRules,
};
