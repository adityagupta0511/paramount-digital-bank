const router = require('express').Router();
const ctrl = require('../controllers/branch.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticateUser } = require('../middlewares/auth.middleware');
const { authorizeRole, authorizePermission } = require('../middlewares/rbac.middleware');
const { onlyFields, listRules, mongoIdParam } = require('../validators/common.validator');
const v = require('../validators/branch.validator');
const { ROLES } = require('../constants/roles');
const { PERMISSIONS } = require('../constants/permissions');

router.use(authenticateUser, authorizeRole(ROLES.ADMIN), authorizePermission(PERMISSIONS.MANAGE_BRANCHES));

router.post('/', onlyFields(v.BRANCH_FIELDS), v.createBranchRules, validate, ctrl.create);
router.get('/', v.listBranchRules, validate, ctrl.list);
router.get('/:id', mongoIdParam(), validate, ctrl.get);
router.patch('/:id', onlyFields(v.BRANCH_FIELDS), v.updateBranchRules, validate, ctrl.update);
router.patch('/:id/status', onlyFields(['status']), v.statusRules, validate, ctrl.setStatus);
router.post('/:id/employees', onlyFields(['employeeIds']), v.assignEmployeesRules, validate, ctrl.assignEmployees);
router.get('/:id/employees', mongoIdParam(), listRules, validate, ctrl.employees);
router.get('/:id/customers', mongoIdParam(), listRules, validate, ctrl.customers);
router.get('/:id/accounts', mongoIdParam(), listRules, validate, ctrl.accounts);

module.exports = router;
