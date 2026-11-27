const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const { make } = require('../utils/controllerFactory');
const s = require('../services/account.service');

// A big opening balance from an employee becomes an approval request (202) instead of an account (201).
const create = asyncHandler(async (req, res) => {
  const r = await s.createAccount(req.user, req.valid, req);
  if (r.queued) return success(res, r.approval, 'Sent for approval. The account is created after an admin approves it.', 202, { queued: true });
  return success(res, r, 'Account created', 201);
});

module.exports = {
  create,
  list: make(s.listAccounts, 'Accounts loaded'),
  get: make(s.getAccount, 'Account loaded'),
  setStatus: make(s.setAccountStatus, 'Account status updated'),
};
