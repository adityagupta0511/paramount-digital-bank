const BankAccount = require('../models/BankAccount');
const User = require('../models/User');
const BankSettings = require('../models/BankSettings');
const ApiError = require('../utils/ApiError');
const accountService = require('./account.service');
const reversalService = require('./reversal.service');
const audit = require('./audit.helpers');
const { postEntry } = require('./ledger.service');
const { notify } = require('./notification.service');
const { formatMinor } = require('../utils/money');
const { ROLES } = require('../constants/roles');
const { USER_STATUS } = require('../constants/statuses');

// Every executor runs INSIDE the approval's database transaction and returns { result, after }.
// `after` runs only after the commit (notifications, audit) and can never undo money movement.

async function money(session, request, reviewer, direction) {
  const p = request.payload;
  const account = await BankAccount.findById(p.account).populate('currency').session(session);
  if (!account) throw ApiError.notFound('Account not found');
  if (String(account.branch) !== String(request.branch)) throw ApiError.conflict('The account moved to another branch after the request was made', 'BRANCH_CHANGED');
  const customer = await User.findById(account.customer).select('status').session(session);
  if (!customer || customer.status !== USER_STATUS.ACTIVE) throw ApiError.conflict('The account holder is inactive', 'CUSTOMER_INACTIVE');

  const settings = await BankSettings.getSettings();
  const { txn } = await postEntry({
    session, account, direction, amount: p.amount, type: request.type, description: p.description,
    performedBy: request.requester, performedByRole: request.requesterRole, approvedBy: reviewer._id, approvalRequest: request._id,
    idempotencyKey: request.idempotencyKey, minBalance: direction === 'debit' ? settings.accountRules.minBalance : 0,
  });
  return {
    result: { transaction: String(txn._id), reference: txn.reference },
    after: async () => {
      await audit(reviewer, null, `transaction.${request.type}`, 'Transaction', txn._id, { reference: txn.reference, approvalRequest: String(request._id) });
      await notify(account.customer, {
        title: direction === 'credit' ? 'Deposit received' : 'Withdrawal made',
        message: `${direction === 'credit' ? 'A deposit of' : 'A withdrawal of'} ${formatMinor(p.amount, account.currency)} was processed. Reference: ${txn.reference}`,
        type: 'success',
        emailText: `${direction === 'credit' ? 'A deposit' : 'A withdrawal'} was processed on your account. Reference: ${txn.reference}.`,
      });
    },
  };
}

async function accountOpening(session, request, reviewer) {
  const p = request.payload;
  const requester = await User.findById(request.requester).session(session);
  if (!requester || requester.status !== USER_STATUS.ACTIVE || requester.role !== ROLES.EMPLOYEE) {
    throw ApiError.conflict('The employee who made this request is no longer active', 'REQUESTER_INACTIVE');
  }
  // Re-check every rule at approval time (customer still active, branch active, no duplicate, ...).
  const ctx = await accountService.prepareAccount(requester, { customer: p.customer, type: p.type, currency: p.currency, openingMinor: p.openingMinor }, { session });
  const account = await accountService.insertAccountInSession(ctx, {
    session, actorId: requester._id, actorRole: requester.role, approvedBy: reviewer._id, approvalRequest: request._id,
  });
  return {
    result: { account: String(account._id), accountNumber: account.accountNumber },
    after: () => accountService.afterAccountCreated(requester, ctx.customer, account, p.type, null),
  };
}

module.exports = {
  deposit: (s, r, v) => money(s, r, v, 'credit'),
  withdrawal: (s, r, v) => money(s, r, v, 'debit'),
  account_opening: accountOpening,
  reversal: reversalService.executeReversal,
  adjustment: reversalService.executeAdjustment,
};
