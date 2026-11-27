const { query } = require('express-validator');
const c = require('./common.validator');

const formatRule = (allowed) => query('format').optional().custom((v) => typeof v === 'string').bail().isIn(allowed).withMessage(`format must be one of: ${allowed.join(', ')}`);

module.exports = {
  receiptRules: [c.mongoIdParam(), formatRule(['pdf', 'json'])],
  statementRules: [c.mongoIdParam(), ...c.dateRangeRules, formatRule(['pdf', 'json', 'csv'])],
};
