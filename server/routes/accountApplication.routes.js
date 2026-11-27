const router = require('express').Router();
const ctrl = require('../controllers/accountApplication.controller');
const validate = require('../middlewares/validate.middleware');
const { onlyFields } = require('../validators/common.validator');
const v = require('../validators/accountApplication.validator');
const { contactLimiter } = require('../middlewares/rateLimit.middleware');

router.post('/', contactLimiter, onlyFields(['fullName', 'email', 'phone', 'dateOfBirth', 'address', 'accountType', 'preferredBranch']), v.createRules, validate, ctrl.submit);
module.exports = router;
