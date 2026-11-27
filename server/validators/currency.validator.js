const { body } = require("express-validator");
const c = require("./common.validator");
const { GENERIC_STATUS } = require("../constants/statuses");

const CURRENCY_FIELDS = [
  "code",
  "name",
  "symbol",
  "decimals",
  "exchangeRate",
  "rateSource",
];

const fields = (required) => {
  const o = (ch) => (required ? ch : ch.optional());
  return [
    o(body("code"))
      .isString()
      .withMessage("Currency code is required")
      .bail()
      .trim()
      .toUpperCase()
      .matches(/^[A-Z]{3}$/)
      .withMessage("Code must be 3 letters (e.g. USD)"),
    o(body("name"))
      .isString()
      .withMessage("Name is required")
      .bail()
      .trim()
      .isLength({ min: 2, max: 60 }),
    o(body("symbol"))
      .isString()
      .withMessage("Symbol is required")
      .bail()
      .trim()
      .isLength({ min: 1, max: 5 }),
    body("decimals")
      .optional()
      .isInt({ min: 0, max: 4 })
      .withMessage("Decimals must be 0-4")
      .toInt(),
    body("exchangeRate")
      .optional()
      .isFloat({ gt: 0 })
      .withMessage("Exchange rate must be greater than 0")
      .toFloat(),
    body("rateSource").optional().isString().trim().isLength({ max: 100 }),
  ];
};

module.exports = {
  CURRENCY_FIELDS,
  createCurrencyRules: fields(true),
  updateCurrencyRules: [c.mongoIdParam(), ...fields(false)],
  statusRules: [
    c.mongoIdParam(),
    body("status")
      .isIn(Object.values(GENERIC_STATUS))
      .withMessage("Status must be active or inactive"),
  ],
  idRules: [c.mongoIdParam()],
  listCurrencyRules: [c.queryEnum("status", Object.values(GENERIC_STATUS))],
};
