const router = require('express').Router();
const ctrl = require('../controllers/settings.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticateUser } = require('../middlewares/auth.middleware');
const { authorizeRole, authorizePermission } = require('../middlewares/rbac.middleware');
const { onlyFields } = require('../validators/common.validator');
const v = require('../validators/settings.validator');
const uploadCtrl = require('../controllers/upload.controller');
const { ROLES } = require('../constants/roles');
const { PERMISSIONS } = require('../constants/permissions');

// PUBLIC: the website needs bank name, logo, contact details and footer.
router.get('/', validate, ctrl.getBranding);
router.get('/logo', uploadCtrl.logo); // the uploaded logo image (public)

router.patch('/', authenticateUser, authorizeRole(ROLES.ADMIN), authorizePermission(PERMISSIONS.MANAGE_BRANDING), onlyFields(v.BRANDING_FIELDS), v.updateBrandingRules, validate, ctrl.updateBranding);

module.exports = router;
