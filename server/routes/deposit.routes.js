const router = require('express').Router();
const ctrl = require('../controllers/transaction.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticateUser } = require('../middlewares/auth.middleware');
const { authorizePermission, authorizeAnyPermission } = require('../middlewares/rbac.middleware');
const { onlyFields } = require('../validators/common.validator');
const v = require('../validators/transaction.validator');
const { PERMISSIONS: P } = require('../constants/permissions');

router.use(authenticateUser);

// Needs the Idempotency-Key header. Same key twice = money moves once.
router.post('/', authorizePermission(P.PROCESS_DEPOSITS), onlyFields(v.MONEY_FIELDS), v.moneyRules, validate, ctrl.deposit);
router.get('/', authorizeAnyPermission(P.PROCESS_DEPOSITS, P.MANAGE_TRANSACTIONS, P.VIEW_ASSIGNED_TRANSACTIONS), v.listTransactionRules, validate, ctrl.listDeposits);

module.exports = router;
