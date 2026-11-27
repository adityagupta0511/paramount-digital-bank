const Transaction = require('../models/Transaction');
const BankAccount = require('../models/BankAccount');
const Transfer = require('../models/Transfer');
const ApiError = require('../utils/ApiError');
const settingsService = require('./settings.service');
const transferService = require('./transfer.service');
const pdf = require('./pdf.service');
const { maskAccount, maskName } = require('./beneficiary.service');
const { branchScope, assertBranchAccess } = require('../utils/scope');
const { formatMinor, fromMinor } = require('../utils/money');
const { toCsv } = require('../utils/csv');
const { ROLES } = require('../constants/roles');

const LABEL = {
  deposit: 'Deposit Receipt', withdrawal: 'Withdrawal Receipt', transfer_debit: 'Fund Transfer Receipt (sent)',
  transfer_credit: 'Fund Transfer Receipt (received)', reversal: 'Reversal Receipt', adjustment: 'Adjustment Receipt',
};
const iso = (d) => d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';

const bankName = async () => (await settingsService.getSettings()).branding.bankName;

// ---------- receipts ----------
async function transactionReceipt(actor, { id }) {
  const filter = actor.role === ROLES.CUSTOMER ? { _id: id, customer: actor._id } : { _id: id, ...branchScope(actor) }; // not yours = 404
  const txn = await Transaction.findOne(filter)
    .populate('account', 'accountNumber type').populate('currency', 'code symbol decimals')
    .populate('branch', 'name').populate('customer', 'fullName customerNumber');
  if (!txn) throw ApiError.notFound('Transaction not found');

  const lines = [
    ['Date', iso(txn.createdAt)],
    ['Account holder', txn.customer.fullName],
    ['Account', maskAccount(txn.account.accountNumber)],
    ['Branch', txn.branch.name],
    ['Type', LABEL[txn.type] || txn.type],
    ['Amount', formatMinor(txn.amount, txn.currency)],
    ['Currency', txn.currency.code],
    ['Status', 'Completed'],
  ];
  if (txn.description) lines.push(['Description', txn.description]);
  if (txn.reason) lines.push(['Reason', txn.reason]);

  if (txn.transferGroupId && txn.type.startsWith('transfer')) {
    const t = await Transfer.findById(txn.transferGroupId).populate('fromAccount', 'accountNumber').populate('toAccount', 'accountNumber').populate('customer receiverCustomer', 'fullName');
    if (t) {
      const other = txn.type === 'transfer_debit' ? [t.toAccount.accountNumber, t.receiverCustomer.fullName, 'To'] : [t.fromAccount.accountNumber, t.customer.fullName, 'From'];
      lines.push([`${other[2]} account`, maskAccount(other[0])], [`${other[2]} name`, maskName(other[1])], ['Transfer reference', t.reference]);
    }
  }
  return {
    bankName: await bankName(), title: LABEL[txn.type] || 'Receipt', reference: txn.reference,
    amountFormatted: formatMinor(txn.amount, txn.currency), lines, data: { reference: txn.reference, type: txn.type, direction: txn.direction, date: txn.createdAt, amount: txn.amount, currency: txn.currency.code },
  };
}

async function transferReceipt(actor, { id }) {
  const t = await transferService.getTransfer(actor, { id }); // already role-filtered and masked for customers
  const isCustomer = actor.role === ROLES.CUSTOMER;
  const lines = [
    ['Date', iso(new Date(t.completedAt))],
    ['From account', isCustomer ? t.fromAccount.accountNumber : maskAccount(t.fromAccount.accountNumber)],
    ['From name', isCustomer ? t.customer.fullName : maskName(t.customer.fullName)],
    ['To account', isCustomer ? t.toAccount.accountNumber : maskAccount(t.toAccount.accountNumber)],
    ['To name', isCustomer ? t.receiverCustomer.fullName : maskName(t.receiverCustomer.fullName)],
    ['Amount', t.amountFormatted], ['Currency', t.currency.code], ['Status', t.status === 'reversed' ? 'Reversed' : 'Completed'],
  ];
  if (t.description) lines.push(['Description', t.description]);
  return {
    bankName: await bankName(), title: 'Fund Transfer Receipt', reference: t.reference, amountFormatted: t.amountFormatted, lines,
    data: { reference: t.reference, status: t.status, amount: t.amount, currency: t.currency.code, date: t.completedAt },
  };
}

const receiptPdf = (r) => pdf.receiptPdf(r);

// ---------- statements ----------
const dayStart = (v) => { const d = new Date(v); if (/^\d{4}-\d{2}-\d{2}$/.test(String(v))) d.setUTCHours(0, 0, 0, 0); return d; };
const dayEnd = (v) => { const d = new Date(v); if (/^\d{4}-\d{2}-\d{2}$/.test(String(v))) d.setUTCHours(23, 59, 59, 999); return d; };
const MAX_ROWS = 5000;

async function accountStatement(actor, { id, from, to }) {
  const account = await BankAccount.findById(id).populate('customer', 'fullName').populate('branch', 'name').populate('currency', 'code symbol decimals');
  if (!account) throw ApiError.notFound('Account not found');
  if (actor.role === ROLES.CUSTOMER) { if (String(account.customer._id) !== String(actor._id)) throw ApiError.notFound('Account not found'); }
  else assertBranchAccess(actor, account);

  const toDate = to ? dayEnd(to) : new Date();
  const fromDate = from ? dayStart(from) : new Date(toDate.getTime() - 30 * 24 * 3600 * 1000);
  if (fromDate > toDate) throw new ApiError(422, '"from" must be before "to"', 'INVALID_RANGE');

  const lastBefore = await Transaction.findOne({ account: account._id, createdAt: { $lt: fromDate } }).sort({ createdAt: -1, _id: -1 });
  const opening = lastBefore ? lastBefore.balanceAfter : 0;
  const found = await Transaction.find({ account: account._id, createdAt: { $gte: fromDate, $lte: toDate } }).sort({ createdAt: 1, _id: 1 }).limit(MAX_ROWS + 1);
  const truncated = found.length > MAX_ROWS;
  const txns = truncated ? found.slice(0, MAX_ROWS) : found;

  const cur = account.currency;
  const fmt = (n) => fromMinor(n, cur.decimals);
  let credits = 0; let debits = 0;
  const rows = txns.map((t) => {
    if (t.direction === 'credit') credits += t.amount; else debits += t.amount;
    return {
      date: iso(t.createdAt).slice(0, 16), reference: t.reference, type: t.type, description: t.description || t.type.replace('_', ' '),
      debit: t.direction === 'debit' ? fmt(t.amount) : '', credit: t.direction === 'credit' ? fmt(t.amount) : '', balance: fmt(t.balanceAfter),
    };
  });
  const closing = txns.length ? txns[txns.length - 1].balanceAfter : opening;

  return {
    bankName: await bankName(),
    account: { accountNumber: account.accountNumber, holder: account.customer.fullName, type: account.type.replace('_', ' '), branch: account.branch.name, currency: cur.code },
    period: { from: fromDate.toISOString(), to: toDate.toISOString() },
    openingBalance: opening, openingBalanceFormatted: formatMinor(opening, cur),
    closingBalance: closing, closingBalanceFormatted: formatMinor(closing, cur),
    totalCredits: credits, totalCreditsFormatted: formatMinor(credits, cur),
    totalDebits: debits, totalDebitsFormatted: formatMinor(debits, cur),
    truncated, rows,
  };
}

const statementPdf = (s) => pdf.statementPdf(s);
const statementCsv = (s) => toCsv(
  [{ key: 'date', label: 'Date' }, { key: 'reference', label: 'Reference' }, { key: 'description', label: 'Description' }, { key: 'debit', label: 'Debit' }, { key: 'credit', label: 'Credit' }, { key: 'balance', label: 'Balance' }],
  s.rows
);

module.exports = { transactionReceipt, transferReceipt, receiptPdf, accountStatement, statementPdf, statementCsv };
