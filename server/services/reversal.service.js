const Transaction = require('../models/Transaction');
const Transfer = require('../models/Transfer');
const TransferUsage = require('../models/TransferUsage');
const BankAccount = require('../models/BankAccount');
const ApprovalRequest = require('../models/ApprovalRequest');
const ApiError = require('../utils/ApiError');
const approvalService = require('./approval.service');
const audit = require('./audit.helpers');
const { postEntry } = require('./ledger.service');
const { notify } = require('./notification.service');
const { toMinor, formatMinor } = require('../utils/money');
const { assertBranchAccess } = require('../utils/scope');
const { TRANSACTION_TYPE, ACCOUNT_STATUS } = require('../constants/statuses');

// Normal movements that can be reversed one by one. Transfer legs are reversed together (via the transfer).
const REVERSIBLE = [TRANSACTION_TYPE.DEPOSIT, TRANSACTION_TYPE.WITHDRAWAL, TRANSACTION_TYPE.ADJUSTMENT];
// Admins act on frozen accounts too. Freezing blocks the CUSTOMER, not the bank's own corrections.
const ADMIN_ALLOWED = [ACCOUNT_STATUS.ACTIVE, ACCOUNT_STATUS.FROZEN];

// ---------- creating requests (maker = admin) ----------
async function requestTransactionReversal(actor, { id, reason }, req) {
  const txn = await Transaction.findById(id).populate('currency');
  if (!txn) throw ApiError.notFound('Transaction not found');
  if (!REVERSIBLE.includes(txn.type)) {
    throw ApiError.conflict(txn.type === TRANSACTION_TYPE.REVERSAL ? 'A reversal cannot be reversed' : 'Transfers must be reversed from the transfer, not from one leg', 'NOT_REVERSIBLE');
  }
  if (await Transaction.exists({ reversalOf: txn._id })) throw ApiError.conflict('This transaction was already reversed', 'ALREADY_REVERSED');
  if (await ApprovalRequest.exists({ type: 'reversal', status: 'pending', 'payload.targetId': String(txn._id) })) {
    throw ApiError.conflict('A reversal request for this transaction is already waiting', 'DUPLICATE_REQUEST');
  }
  return approvalService.createRequest({
    actor, type: 'reversal', reason,
    payload: { kind: 'transaction', targetId: String(txn._id) },
    summary: `Reverse ${txn.type} ${txn.reference} (${formatMinor(txn.amount, txn.currency)})`,
    account: txn.account, customer: txn.customer, branch: txn.branch, amount: txn.amount, currency: txn.currency._id,
  }, req);
}

async function requestTransferReversal(actor, { id, reason }, req) {
  const transfer = await Transfer.findById(id).populate('currency');
  if (!transfer) throw ApiError.notFound('Transfer not found');
  if (transfer.status !== 'completed') throw ApiError.conflict('This transfer was already reversed', 'ALREADY_REVERSED');
  if (await ApprovalRequest.exists({ type: 'reversal', status: 'pending', 'payload.targetId': String(transfer._id) })) {
    throw ApiError.conflict('A reversal request for this transfer is already waiting', 'DUPLICATE_REQUEST');
  }
  return approvalService.createRequest({
    actor, type: 'reversal', reason,
    payload: { kind: 'transfer', targetId: String(transfer._id) },
    summary: `Reverse transfer ${transfer.reference} (${formatMinor(transfer.amount, transfer.currency)})`,
    account: transfer.fromAccount, customer: transfer.customer, branch: transfer.fromBranch, amount: transfer.amount, currency: transfer.currency._id,
  }, req);
}

async function requestAdjustment(actor, { id, direction, amount: rawAmount, reason }, req) {
  const account = await BankAccount.findById(id).populate('currency');
  if (!account) throw ApiError.notFound('Account not found');
  assertBranchAccess(actor, account);
  if (account.status === ACCOUNT_STATUS.INACTIVE) throw ApiError.conflict('Inactive accounts cannot be adjusted', 'ACCOUNT_NOT_ACTIVE');
  const amount = toMinor(rawAmount, account.currency.decimals);
  if (amount < 1) throw new ApiError(422, 'Amount must be greater than zero', 'INVALID_AMOUNT');
  return approvalService.createRequest({
    actor, type: 'adjustment', reason,
    payload: { account: String(account._id), direction, amount },
    summary: `${direction === 'credit' ? 'Add' : 'Remove'} ${formatMinor(amount, account.currency)} ${direction === 'credit' ? 'to' : 'from'} account ${account.accountNumber} (adjustment)`,
    account: account._id, customer: account.customer, branch: account.branch, amount, currency: account.currency._id,
  }, req);
}

// ---------- executing (called inside the approval's database transaction) ----------
const wrapFunds = (err) => {
  if (err.code === 'INSUFFICIENT_FUNDS') return ApiError.conflict('The account no longer has enough balance for this operation', 'INSUFFICIENT_FUNDS');
  return err;
};

async function executeReversal(session, request, reviewer) {
  const { kind, targetId } = request.payload;
  const common = { reason: request.reason, performedBy: request.requester, performedByRole: request.requesterRole, approvedBy: reviewer._id, approvalRequest: request._id, session, allowedStatuses: ADMIN_ALLOWED };
  const done = [];

  try {
    if (kind === 'transaction') {
      const orig = await Transaction.findById(targetId).session(session);
      if (!orig || !REVERSIBLE.includes(orig.type)) throw ApiError.conflict('This transaction cannot be reversed', 'NOT_REVERSIBLE');
      if (await Transaction.exists({ reversalOf: orig._id }).session(session)) throw ApiError.conflict('This transaction was already reversed', 'ALREADY_REVERSED');
      const account = await BankAccount.findById(orig.account).populate('currency').session(session);
      const { txn } = await postEntry({
        ...common, account, amount: orig.amount, type: TRANSACTION_TYPE.REVERSAL, reversalOf: orig._id,
        direction: orig.direction === 'credit' ? 'debit' : 'credit', description: `Reversal of ${orig.reference}`,
      });
      done.push({ txn, customer: account.customer });
    } else {
      // Claim the transfer atomically: a second reversal finds status "reversed" and stops here.
      const transfer = await Transfer.findOneAndUpdate({ _id: targetId, status: 'completed' }, { status: 'reversed', reversedAt: new Date() }, { session });
      if (!transfer) throw ApiError.conflict('This transfer was already reversed', 'ALREADY_REVERSED');
      const [toAcc, fromAcc] = await Promise.all([
        BankAccount.findById(transfer.toAccount).populate('currency').session(session),
        BankAccount.findById(transfer.fromAccount).populate('currency').session(session),
      ]);
      const group = String(transfer._id);
      // 1. take the money back from the receiver (fails cleanly if they already spent it)
      const r1 = await postEntry({ ...common, account: toAcc, amount: transfer.amount, type: TRANSACTION_TYPE.REVERSAL, reversalOf: transfer.creditTransaction, direction: 'debit', transferGroupId: group, description: `Reversal of transfer ${transfer.reference}` });
      // 2. give it back to the sender
      const r2 = await postEntry({ ...common, account: fromAcc, amount: transfer.amount, type: TRANSACTION_TYPE.REVERSAL, reversalOf: transfer.debitTransaction, direction: 'credit', transferGroupId: group, description: `Reversal of transfer ${transfer.reference}` });
      // the sender gets the daily limit back
      await TransferUsage.updateOne(
        { customer: transfer.customer, day: transfer.createdAt.toISOString().slice(0, 10) },
        [{ $set: { total: { $max: [0, { $subtract: ['$total', transfer.amount] }] } } }],
        { session }
      );
      done.push({ txn: r1.txn, customer: transfer.receiverCustomer }, { txn: r2.txn, customer: transfer.customer });
    }
  } catch (err) {
    throw wrapFunds(err);
  }

  return {
    result: { transactions: done.map((d) => String(d.txn._id)), references: done.map((d) => d.txn.reference) },
    after: async () => {
      await audit(reviewer, null, 'transaction.reverse', 'ApprovalRequest', request._id, { kind, targetId, references: done.map((d) => d.txn.reference), reason: request.reason });
      for (const d of done) {
        await notify(d.customer, { title: 'Transaction reversed', message: `A transaction on your account was reversed. Reference: ${d.txn.reference}`, type: 'warning', emailText: `A transaction on your account was reversed. Reference: ${d.txn.reference}.` });
      }
    },
  };
}

async function executeAdjustment(session, request, reviewer) {
  const p = request.payload;
  const account = await BankAccount.findById(p.account).populate('currency').session(session);
  if (!account) throw ApiError.notFound('Account not found');
  let posted;
  try {
    posted = await postEntry({
      session, account, direction: p.direction, amount: p.amount, type: TRANSACTION_TYPE.ADJUSTMENT,
      description: 'Adjustment by the bank', reason: request.reason, performedBy: request.requester, performedByRole: request.requesterRole,
      approvedBy: reviewer._id, approvalRequest: request._id, allowedStatuses: ADMIN_ALLOWED,
    });
  } catch (err) {
    throw wrapFunds(err);
  }
  return {
    result: { transaction: String(posted.txn._id), reference: posted.txn.reference },
    after: async () => {
      await audit(reviewer, null, 'transaction.adjustment', 'ApprovalRequest', request._id, { reference: posted.txn.reference, reason: request.reason });
      await notify(account.customer, { title: 'Account adjusted', message: `The bank adjusted your account. Reference: ${posted.txn.reference}`, type: 'warning', emailText: `The bank made an adjustment on your account. Reference: ${posted.txn.reference}.` });
    },
  };
}

module.exports = { requestTransactionReversal, requestTransferReversal, requestAdjustment, executeReversal, executeAdjustment };
