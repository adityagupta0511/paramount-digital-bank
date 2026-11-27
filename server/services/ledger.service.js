const BankAccount = require('../models/BankAccount');
const Transaction = require('../models/Transaction');
const ApiError = require('../utils/ApiError');
const { generateTransactionReference } = require('../utils/generators');
const { ACCOUNT_STATUS } = require('../constants/statuses');

/**
 * THE ONLY PLACE where a balance is changed.
 * Always call it inside runInTransaction(session).
 *
 *  1. Atomic conditional update of the balance. A debit only matches when
 *     balance >= amount, so the balance can never go below zero, even with 1000 parallel requests.
 *  2. A ledger row (Transaction) with the new balance, in the SAME database transaction.
 */
async function postEntry({
  session, account, direction, amount, type, description, reason,
  performedBy, performedByRole, approvedBy, approvalRequest, reversalOf, transferGroupId, idempotencyKey,
  reference, minBalance = 0, allowedStatuses = [ACCOUNT_STATUS.ACTIVE],
}) {
  const filter = { _id: account._id, status: { $in: allowedStatuses } };
  if (direction === 'debit') filter.balance = { $gte: amount + minBalance };

  const updated = await BankAccount.findOneAndUpdate(
    filter,
    { $inc: { balance: direction === 'credit' ? amount : -amount } },
    { new: true, session }
  );

  if (!updated) {
    const fresh = await BankAccount.findById(account._id).session(session);
    if (!fresh) throw ApiError.notFound('Account not found');
    if (!allowedStatuses.includes(fresh.status)) {
      throw ApiError.conflict(`This account is ${fresh.status}. Only active accounts can be used.`, 'ACCOUNT_NOT_ACTIVE');
    }
    throw ApiError.conflict('Insufficient balance', 'INSUFFICIENT_FUNDS');
  }

  const [txn] = await Transaction.create(
    [{
      reference: reference || generateTransactionReference(),
      type, direction,
      account: account._id,
      customer: account.customer,
      branch: account.branch,
      currency: account.currency?._id || account.currency,
      amount,
      balanceAfter: updated.balance,
      description, reason, performedBy, performedByRole, approvedBy, approvalRequest, reversalOf, transferGroupId, idempotencyKey,
    }],
    { session }
  );
  return { account: updated, txn };
}

module.exports = { postEntry };
