const router = require('express').Router();
const ctrl = require('../controllers/approval.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticateUser } = require('../middlewares/auth.middleware');
const { authorizeRole, authorizePermission } = require('../middlewares/rbac.middleware');
const { onlyFields } = require('../validators/common.validator');
const v = require('../validators/approval.validator');
const { ROLES } = require('../constants/roles');
const { PERMISSIONS } = require('../constants/permissions');

router.use(authenticateUser, authorizeRole(ROLES.ADMIN, ROLES.EMPLOYEE));

// Admin sees all requests. An employee sees only the requests he/she made.
router.get('/', v.listApprovalRules, validate, ctrl.list);
router.get('/:id', v.idRules, validate, ctrl.get);
router.post('/:id/cancel', v.idRules, validate, ctrl.cancel); // only the person who made the request

// Only an admin with approve_requests, and never the person who made the request.
const checker = [authorizeRole(ROLES.ADMIN), authorizePermission(PERMISSIONS.APPROVE_REQUESTS)];
router.post('/:id/approve', ...checker, onlyFields(['note']), v.approveRules, validate, ctrl.approve);
router.post('/:id/reject', ...checker, onlyFields(['reason']), v.rejectRules, validate, ctrl.reject);

module.exports = router;
