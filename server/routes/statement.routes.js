const router = require('express').Router();
const ctrl = require('../controllers/document.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticateUser } = require('../middlewares/auth.middleware');
const { authorizeAnyPermission } = require('../middlewares/rbac.middleware');
const v = require('../validators/document.validator');
const { PERMISSIONS: P } = require('../constants/permissions');

router.use(authenticateUser, authorizeAnyPermission(P.VIEW_OWN_ACCOUNT, P.MANAGE_ACCOUNTS, P.VIEW_ASSIGNED_TRANSACTIONS, P.CREATE_ACCOUNTS, P.MANAGE_ASSIGNED_CUSTOMERS));

router.get('/accounts/:id', v.statementRules, validate, ctrl.statement);

module.exports = router;
