const router = require('express').Router();
const ctrl = require('../controllers/upload.controller');
const validate = require('../middlewares/validate.middleware');
const parseUpload = require('../middlewares/upload.middleware');
const { authenticateUser } = require('../middlewares/auth.middleware');
const { authorizeRole, authorizePermission, authorizeAnyPermission } = require('../middlewares/rbac.middleware');
const { sensitiveLimiter } = require('../middlewares/rateLimit.middleware');
const { onlyFields } = require('../validators/common.validator');
const v = require('../validators/upload.validator');
const { ROLES } = require('../constants/roles');
const { PERMISSIONS: P } = require('../constants/permissions');

router.use(authenticateUser);

// ----- the logged-in person's own files -----
router.post('/me/documents', authorizeRole(ROLES.CUSTOMER), authorizePermission(P.MANAGE_OWN_PROFILE), sensitiveLimiter, parseUpload, onlyFields(['kind']), v.documentRules, validate, ctrl.uploadDocument);
router.get('/me/documents', authorizeRole(ROLES.CUSTOMER), authorizePermission(P.MANAGE_OWN_PROFILE), validate, ctrl.list);
router.post('/me/profile-image', authorizeRole(ROLES.CUSTOMER, ROLES.EMPLOYEE), sensitiveLimiter, parseUpload, onlyFields([]), validate, ctrl.uploadProfileImage);

// ----- bank logo (admin) -----
router.post('/branding/logo', authorizeRole(ROLES.ADMIN), authorizePermission(P.MANAGE_BRANDING), sensitiveLimiter, parseUpload, onlyFields([]), validate, ctrl.uploadLogo);

// ----- staff managing a customer's documents (employee: own branch only) -----
router.post('/customers/:customerId/documents', authorizeAnyPermission(P.MANAGE_CUSTOMERS, P.MANAGE_ASSIGNED_CUSTOMERS), sensitiveLimiter, parseUpload, onlyFields(['kind']), v.documentRules, validate, ctrl.uploadDocument);
router.get('/customers/:customerId/documents', authorizeAnyPermission(P.VIEW_CUSTOMER_DOCUMENTS), v.customerParam, validate, ctrl.list);

// ----- one file: access is checked inside the service (owner / admin / same-branch employee with permission) -----
router.get('/:id/download', v.idRules, validate, ctrl.download);
router.delete('/:id', v.idRules, validate, ctrl.remove);

module.exports = router;
