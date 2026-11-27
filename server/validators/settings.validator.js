const { body } = require("express-validator");

const int = (path, max = 1e12) =>
  body(path)
    .optional()
    .isInt({ min: 0, max })
    .withMessage(`${path} must be a whole number >= 0`)
    .toInt();
const bool = (path) =>
  body(path)
    .optional()
    .isBoolean()
    .withMessage(`${path} must be true or false`)
    .toBoolean();
const text = (path, max = 200) =>
  body(path)
    .optional({ values: "null" })
    .isString()
    .withMessage(`${path} must be text`)
    .bail()
    .trim()
    .isLength({ max })
    .withMessage(`${path} is too long`);
const url = (path) =>
  body(path)
    .optional({ values: "falsy" })
    .isString()
    .bail()
    .trim()
    .isURL({ protocols: ["http", "https"], require_protocol: true })
    .withMessage(`${path} must be a full http(s) URL`);

const SETTINGS_FIELDS = [
  "security",
  "accountRules",
  "transactionLimits",
  "approvals",
  "notifications",
];
// All money values in settings are INTEGERS in minor units (e.g. 5000000 = 50,000.00 for a 2-decimal currency).
const updateSettingsRules = [
  int("security.maxLoginAttempts", 20),
  int("security.lockMinutes", 1440),
  int("security.beneficiaryCoolingMinutes", 10080),
  int("accountRules.minOpeningBalance"),
  int("accountRules.minBalance"),
  int("transactionLimits.maxPerTransfer"),
  int("transactionLimits.maxDailyTransfer"),
  int("transactionLimits.maxPerWithdrawal"),
  int("transactionLimits.maxPerDeposit"),
  int("approvals.depositThreshold"),
  int("approvals.withdrawalThreshold"),
  int("approvals.accountOpeningThreshold"),
  bool("notifications.emailEnabled"),
  bool("notifications.inAppEnabled"),
];

const BRANDING_FIELDS = [
  "bankName",
  "tagline",
  "logoUrl",
  "heroImageUrl",
  "contactEmail",
  "contactPhone",
  "address",
  "website",
  "footerText",
];
const updateBrandingRules = [
  body("bankName")
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ min: 2, max: 80 }),
  text("tagline", 150),
  url("logoUrl"),
  url("heroImageUrl"),
  body("contactEmail")
    .optional({ values: "falsy" })
    .isString()
    .bail()
    .trim()
    .isEmail()
    .withMessage("Enter a valid contact email")
    .toLowerCase(),
  text("contactPhone", 30),
  text("address", 250),
  url("website"),
  text("footerText", 250),
];

module.exports = {
  SETTINGS_FIELDS,
  BRANDING_FIELDS,
  updateSettingsRules,
  updateBrandingRules,
};
