const { body } = require('express-validator');
const c = require('./common.validator');
const { CUSTOMER_DOC_KINDS } = require('../services/upload.service');

module.exports = {
  documentRules: [c.mongoIdParam('customerId').optional(), body('kind').isIn(CUSTOMER_DOC_KINDS).withMessage(`kind must be one of: ${CUSTOMER_DOC_KINDS.join(', ')}`)],
  customerParam: [c.mongoIdParam('customerId')],
  idRules: [c.mongoIdParam()],
};
