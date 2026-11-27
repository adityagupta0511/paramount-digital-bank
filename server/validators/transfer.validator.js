const { body, header } = require("express-validator");
const c = require("./common.validator");
const tv = require("./transaction.validator");

const TRANSFER_FIELDS = [
  "fromAccount",
  "beneficiary",
  "toAccount",
  "amount",
  "description",
  "password",
];

const createTransferRules = [
  header("idempotency-key")
    .isString()
    .withMessage("Idempotency-Key header is required")
    .bail()
    .matches(/^[A-Za-z0-9_-]{8,100}$/)
    .withMessage(
      "Idempotency-Key must be 8-100 letters, numbers, dash or underscore",
    ),
  body("fromAccount")
    .isMongoId()
    .withMessage("Choose the account to send from"),
  body("beneficiary").optional().isMongoId().withMessage("Invalid beneficiary"),
  body("toAccount")
    .optional()
    .isMongoId()
    .withMessage("Invalid destination account"),
  body("beneficiary")
    .custom(
      (_v, { req }) =>
        Boolean(req.body.beneficiary) !== Boolean(req.body.toAccount),
    )
    .withMessage(
      "Choose exactly one: a saved beneficiary OR one of your own accounts",
    ),
  c.amountRule("amount"),
  body("description")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 200 })
    .withMessage("Description is too long"),
  body("password")
    .isString()
    .withMessage("Enter your password to confirm")
    .bail()
    .isLength({ min: 1, max: 128 }),
];

const listTransferRules = [...tv.listTransactionRules];

module.exports = {
  TRANSFER_FIELDS,
  createTransferRules,
  listTransferRules,
  idRules: [c.mongoIdParam()],
};
