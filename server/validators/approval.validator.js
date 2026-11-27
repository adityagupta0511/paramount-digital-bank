const { body } = require('express-validator');
const c = require('./common.validator');
const { APPROVAL_TYPE, APPROVAL_STATUS } = require('../constants/statuses');

const reasonRule = (field = 'reason') =>
  body(field).isString().withMessage('A reason is required').bail().trim().isLength({ min: 3, max: 300 }).withMessage('Reason must be 3-300 characters');

module.exports = {
  listApprovalRules: [...c.listRules, ...c.dateRangeRules, c.queryEnum('status', Object.values(APPROVAL_STATUS)), c.queryEnum('type', Object.values(APPROVAL_TYPE)), c.queryMongoId('requester')],
  idRules: [c.mongoIdParam()],
  approveRules: [c.mongoIdParam(), body('note').optional().isString().trim().isLength({ max: 300 })],
  rejectRules: [c.mongoIdParam(), reasonRule()],
  reverseRules: [c.mongoIdParam(), reasonRule()],
  adjustmentRules: [
    c.mongoIdParam(),
    body('direction').isIn(['credit', 'debit']).withMessage('Direction must be credit or debit'),
    c.amountRule('amount'),
    reasonRule(),
  ],
};
