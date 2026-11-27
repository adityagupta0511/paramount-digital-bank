const { body } = require('express-validator');
const { ROLE_LIST } = require('../constants/roles');

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/;
const PASSWORD_MESSAGE = 'Password must be 8-64 characters with an uppercase letter, a lowercase letter, a number and a symbol.';

// .isString() is important: it blocks NoSQL injection like { "$gt": "" }
const newPassword = (field) =>
  body(field).isString().withMessage('Password is required').matches(PASSWORD_REGEX).withMessage(PASSWORD_MESSAGE);

const loginRules = [
  body('identifier').isString().trim().isLength({ min: 3, max: 120 }).withMessage('Enter your email or username'),
  body('password').isString().isLength({ min: 1, max: 128 }).withMessage('Enter your password'),
  body('role').isIn(ROLE_LIST).withMessage('Choose a valid login type'),
];

const forgotPasswordRules = [body('email').isString().trim().isEmail().withMessage('Enter a valid email').toLowerCase()];

const resetPasswordRules = [
  body('token').isString().isLength({ min: 32, max: 200 }).withMessage('Invalid reset link'),
  newPassword('newPassword'),
];

const changePasswordRules = [
  body('currentPassword').isString().isLength({ min: 1, max: 128 }).withMessage('Enter your current password'),
  newPassword('newPassword'),
];

module.exports = {
  newPassword,
  PASSWORD_REGEX,
  PASSWORD_MESSAGE,
  loginRules,
  forgotPasswordRules,
  resetPasswordRules,
  changePasswordRules,
};
