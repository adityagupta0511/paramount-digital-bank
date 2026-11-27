const router = require('express').Router();
const ctrl = require('../controllers/document.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticateUser } = require('../middlewares/auth.middleware');
const { authorizeAnyPermission } = require('../middlewares/rbac.middleware');
const v = require('../validators/document.validator');
const { PERMISSIONS: P } = require('../constants/permissions');

// Customer: own receipts only. Employee: own branch. Admin: all. Wrong owner/branch = 404.
router.use(authenticateUser, authorizeAnyPermission(P.VIEW_OWN_TRANSACTIONS, P.MANAGE_TRANSACTIONS, P.VIEW_ASSIGNED_TRANSACTIONS, P.PROCESS_DEPOSITS, P.PROCESS_WITHDRAWALS));

router.get('/transactions/:id', v.receiptRules, validate, ctrl.transactionReceipt);
router.get('/transfers/:id', v.receiptRules, validate, ctrl.transferReceipt);

module.exports = router;
