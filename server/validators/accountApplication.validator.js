const { body, query } = require('express-validator');
const { ACCOUNT_TYPES } = require('../constants/statuses');
const common = require('./common.validator');

const createRules = [
  body('fullName').isString().trim().isLength({ min: 2, max: 120 }),
  body('email').isEmail().normalizeEmail().isLength({ max: 254 }),
  common.phoneRule(true),
  common.adultDobRule(true),
  body('address').isObject(),
  body('address.line1').isString().trim().isLength({ min: 3, max: 120 }),
  body('address.line2').optional().isString().trim().isLength({ max: 120 }),
  body('address.city').isString().trim().isLength({ min: 2, max: 80 }),
  body('address.state').isString().trim().isLength({ min: 2, max: 80 }),
  body('address.postalCode').isString().trim().matches(/^[0-9A-Za-z -]{4,12}$/),
  body('address.country').optional().isString().trim().isLength({ min: 2, max: 60 }),
  body('accountType').isIn(ACCOUNT_TYPES),
  body('preferredBranch').optional().isString().trim().isLength({ max: 120 }),
];

const listRules = [
  ...common.listRules,
  query('status').optional().isIn(['pending', 'reviewing', 'approved', 'rejected']),
];
const updateRules = [
  common.mongoIdParam(),
  body('status').isIn(['reviewing', 'approved', 'rejected']),
  body('reviewNote').optional().isString().trim().isLength({ max: 500 }),
];

module.exports = { createRules, listRules, updateRules };
