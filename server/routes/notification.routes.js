const router = require('express').Router();
const { query } = require('express-validator');
const ctrl = require('../controllers/notification.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticateUser } = require('../middlewares/auth.middleware');
const { listRules, mongoIdParam } = require('../validators/common.validator');

router.use(authenticateUser); // every role sees only its own notifications

router.get('/', listRules, query('unread').optional().isBoolean().toBoolean(), validate, ctrl.list);
router.patch('/read-all', validate, ctrl.markAllRead);
router.patch('/:id/read', mongoIdParam(), validate, ctrl.markRead);

module.exports = router;
