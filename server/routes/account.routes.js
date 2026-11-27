const router = require('express').Router();
const ctrl = require('../controllers/account.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticateUser } = require('../middlewares/auth.middleware');
const { authorizeRole, authorizePermission, authorizeAnyPermission } = require('../middlewares/rbac.middleware');
const { onlyFields } = require('../validators/common.validator');
const v = require('../validators/account.validator');
const approvalCtrl = require('../controllers/approval.controller');
const av = require('../validators/approval.validator');
const { ROLES } = require('../constants/roles');
const { PERMISSIONS: P } = require('../constants/permissions');

router.use(authenticateUser);

const createFields = (req) => (req.user.role === ROLES.ADMIN ? v.ACCOUNT_CREATE_FIELDS : v.ACCOUNT_CREATE_FIELDS.filter((f) => f !== 'branch'));

router.post('/', authorizeAnyPermission(P.MANAGE_ACCOUNTS, P.CREATE_ACCOUNTS), onlyFields(createFields), v.createAccountRules, validate, ctrl.create);
router.get('/', authorizeAnyPermission(P.MANAGE_ACCOUNTS, P.CREATE_ACCOUNTS, P.MANAGE_ASSIGNED_CUSTOMERS), v.listAccountRules, validate, ctrl.list);
router.get('/:id', authorizeAnyPermission(P.MANAGE_ACCOUNTS, P.CREATE_ACCOUNTS, P.MANAGE_ASSIGNED_CUSTOMERS), v.idRules, validate, ctrl.get);
router.patch('/:id/status', authorizeRole(ROLES.ADMIN), authorizePermission(P.MANAGE_ACCOUNTS), onlyFields(['status', 'reason']), v.accountStatusRules, validate, ctrl.setStatus);

// Admin only. Creates an adjustment REQUEST (reason required). Another admin must approve it.
router.post('/:id/adjustments', authorizeRole(ROLES.ADMIN), authorizePermission(P.MANAGE_TRANSACTIONS), onlyFields(['direction', 'amount', 'reason']), av.adjustmentRules, validate, approvalCtrl.adjustAccount);

module.exports = router;
