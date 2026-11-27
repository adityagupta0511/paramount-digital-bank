const { body } = require('express-validator');
const c = require('./common.validator');
const { GENERIC_STATUS } = require('../constants/statuses');

const BRANCH_FIELDS = ['name', 'code', 'address', 'phone', 'email', 'manager'];

const branchFields = (required) => {
  const o = (ch) => (required ? ch : ch.optional());
  return [
    o(body('name')).isString().withMessage('Branch name is required').bail().trim().isLength({ min: 2, max: 80 }).withMessage('Branch name must be 2-80 characters'),
    o(body('code')).isString().withMessage('Branch code is required').bail().trim().toUpperCase().matches(/^[A-Z0-9-]{2,10}$/).withMessage('Code: 2-10 letters, numbers or dash'),
    c.addressRule(),
    c.phoneRule(false),
    body('email').optional().isString().bail().trim().isEmail().withMessage('Enter a valid email').toLowerCase(),
    body('manager').optional().isMongoId().withMessage('Invalid manager'),
  ];
};

const createBranchRules = branchFields(true);
const updateBranchRules = [c.mongoIdParam(), ...branchFields(false)];
const statusRules = [c.mongoIdParam(), body('status').isIn(Object.values(GENERIC_STATUS)).withMessage('Status must be active or inactive')];
const assignEmployeesRules = [
  c.mongoIdParam(),
  body('employeeIds').isArray({ min: 1, max: 50 }).withMessage('Choose 1-50 employees').bail()
    .custom((a) => a.every((x) => typeof x === 'string' && /^[a-f\d]{24}$/i.test(x))).withMessage('Invalid employee ID')
    .customSanitizer((a) => [...new Set(a)]),
];
const listBranchRules = [...c.listRules, c.queryEnum('status', Object.values(GENERIC_STATUS))];

module.exports = { BRANCH_FIELDS, createBranchRules, updateBranchRules, statusRules, assignEmployeesRules, listBranchRules };
