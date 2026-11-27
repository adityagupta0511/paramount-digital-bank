const router = require('express').Router();
const ctrl = require('../controllers/accountApplication.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticateUser } = require('../middlewares/auth.middleware');
const { authorizeRole, authorizePermission } = require('../middlewares/rbac.middleware');
const { onlyFields } = require('../validators/common.validator');
const v = require('../validators/accountApplication.validator');
const { ROLES } = require('../constants/roles');
const { PERMISSIONS } = require('../constants/permissions');

router.use(authenticateUser, authorizeRole(ROLES.ADMIN), authorizePermission(PERMISSIONS.MANAGE_ACCOUNTS));
router.get('/', v.listRules, validate, ctrl.list);
router.get('/:id', v.updateRules[0], validate, ctrl.get);
router.patch('/:id', onlyFields(['status', 'reviewNote']), v.updateRules, validate, ctrl.update);
module.exports = router;
