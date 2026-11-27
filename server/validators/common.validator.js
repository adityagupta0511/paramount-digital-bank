const { body, param, query } = require('express-validator');
const ApiError = require('../utils/ApiError');

const mongoIdParam = (name = 'id') => param(name).isMongoId().withMessage('Invalid ID');

const listRules = [
  query('page').optional().isInt({ min: 1, max: 100000 }).withMessage('Invalid page').toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1-100').toInt(),
  query('search').optional().custom((v) => typeof v === 'string').withMessage('search must be a single value').bail().trim().isLength({ max: 100 }).withMessage('Search is too long'),
  query('sortBy').optional().isString().isLength({ max: 30 }),
  query('order').optional().isIn(['asc', 'desc']).withMessage('Order must be asc or desc'),
];

const dateRangeRules = [
  query('from').optional().isISO8601().withMessage('Invalid "from" date'),
  query('to').optional().isISO8601().withMessage('Invalid "to" date'),
];

// A filter must be ONE value. ?status=a&status=b (an array) is refused.
const scalar = (name) => (v) => typeof v === 'string' || Promise.reject(new Error(`${name} must be a single value`));
const queryMongoId = (name) => query(name).optional().custom(scalar(name)).bail().isMongoId().withMessage(`Invalid ${name}`);
const queryEnum = (name, values) => query(name).optional().custom(scalar(name)).bail().isIn(values).withMessage(`Invalid ${name}`);

const ADDRESS_KEYS = ['line1', 'line2', 'city', 'state', 'postalCode', 'country'];
const addressRule = () =>
  body('address')
    .optional()
    .isObject().withMessage('Address must be an object').bail()
    .custom((v) => Object.values(v).every((x) => typeof x === 'string' && x.length <= 100)).withMessage('Address fields must be text up to 100 characters')
    .customSanitizer((v) => Object.fromEntries(ADDRESS_KEYS.filter((k) => typeof v[k] === 'string' && v[k].trim()).map((k) => [k, v[k].trim()])));

const phoneRule = (required = false) => {
  const c = body('phone');
  return (required ? c : c.optional()).isString().withMessage('Phone is required').bail().trim().matches(/^\+?[0-9\s-]{7,20}$/).withMessage('Enter a valid phone number');
};

const adultDobRule = (required = false) => {
  const c = body('dateOfBirth');
  return (required ? c : c.optional())
    .isISO8601().withMessage('Enter a valid date of birth').bail()
    .toDate()
    .custom((d) => {
      const limit = new Date();
      limit.setFullYear(limit.getFullYear() - 18);
      return d <= limit && d.getFullYear() > 1900;
    }).withMessage('Must be at least 18 years old');
};

// Rejects ANY body field that is not on the list (explicit mass-assignment protection).
// `allowed` can be an array, or a function (req) => array when it depends on the role.
const onlyFields = (allowed) => (req, _res, next) => {
  const list = typeof allowed === 'function' ? allowed(req) : allowed;
  const extra = Object.keys(req.body || {}).filter((k) => !list.includes(k));
  if (extra.length) return next(new ApiError(422, `Not allowed: ${extra.join(', ')}`, 'FIELD_NOT_ALLOWED'));
  next();
};

// Money input: a number or string like 100 / "100.50". Converted to minor units in the service
// (the number of decimals depends on the currency).
const amountRule = (field, { required = true } = {}) => {
  const c = body(field);
  return (required ? c : c.optional())
    .custom((v) => typeof v === 'string' || typeof v === 'number').withMessage('Amount must be a number').bail()
    .customSanitizer((v) => String(v).trim())
    .matches(/^\d{1,12}(\.\d{1,4})?$/).withMessage('Enter a valid amount (positive number)');
};

module.exports = {
  mongoIdParam, listRules, dateRangeRules, queryMongoId, queryEnum,
  addressRule, phoneRule, adultDobRule, onlyFields, amountRule,
};
