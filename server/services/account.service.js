const BankAccount = require('../models/BankAccount');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const Currency = require('../models/Currency');
const ApiError = require('../utils/ApiError');
const audit = require('./audit.helpers');
const settingsService = require('./settings.service');
const branchService = require('./branch.service');
const approvalService = require('./approval.service');
const ApprovalRequest = require('../models/ApprovalRequest');
const { notify } = require('./notification.service');
const { runInTransaction } = require('../utils/db');
const { toMinor, formatMinor } = require('../utils/money');
const { generateAccountNumber, generateTransactionReference } = require('../utils/generators');
const { branchScope, assertBranchAccess } = require('../utils/scope');
const { paginate, searchRegex, str, escapeRegex } = require('../utils/pagination');
const { getEffectivePermissions, PERMISSIONS } = require('../constants/permissions');
const { ROLES } = require('../constants/roles');
const { ACCOUNT_STATUS, USER_STATUS, GENERIC_STATUS } = require('../constants/statuses');

const POPULATE = [
  { path: 'customer', select: 'fullName customerNumber email' },
  { path: 'branch', select: 'name code' },
  { path: 'currency', select: 'code symbol decimals' },
];

function presentAccount(acc) {
  const o = acc.toJSON();
  o.balanceFormatted = formatMinor(acc.balance, acc.currency);
  return o;
}

// Validates everything. Returns what is needed to insert the account. Used by direct creation AND by approval.
async function prepareAccount(actor, data, { session } = {}) {
  const settings = await settingsService.getSettings();

  let customerQuery = User.findOne({ _id: data.customer, role: ROLES.CUSTOMER });
  if (session) customerQuery = customerQuery.session(session);
  const customer = await customerQuery;
  if (!customer) throw ApiError.notFound('Customer not found');
  if (actor.role === ROLES.EMPLOYEE) assertBranchAccess(actor, customer); // employee: own-branch customers only
  if (customer.status !== USER_STATUS.ACTIVE) throw ApiError.conflict('The customer is inactive', 'CUSTOMER_INACTIVE');

  const branchId = actor.role === ROLES.EMPLOYEE ? actor.branch : data.branch || customer.branch;
  if (String(branchId) !== String(customer.branch)) throw new ApiError(422, 'Account branch must match the customer branch', 'BRANCH_MISMATCH');
  const branch = await branchService.getActiveBranch(branchId);

  let currencyQuery = data.currency ? Currency.findById(data.currency) : Currency.findOne({ isDefault: true });
  if (session) currencyQuery = currencyQuery.session(session);
  const currency = await currencyQuery;
  if (!currency) throw new ApiError(422, data.currency ? 'Currency not found' : 'No default currency is set up yet', 'CURRENCY_REQUIRED');
  if (currency.status !== GENERIC_STATUS.ACTIVE) throw ApiError.conflict('This currency is inactive', 'CURRENCY_INACTIVE');

  let opening = 0;
  if (data.openingMinor !== undefined) opening = data.openingMinor; // already in minor units (approved requests)
  else if (data.openingBalance !== undefined) opening = toMinor(data.openingBalance, currency.decimals);
  if (opening < settings.accountRules.minOpeningBalance) {
    throw new ApiError(422, `Opening balance must be at least ${formatMinor(settings.accountRules.minOpeningBalance, currency)}`, 'OPENING_BALANCE_TOO_LOW');
  }
  if (opening > settings.transactionLimits.maxPerDeposit) throw new ApiError(422, 'Opening balance is above the deposit limit', 'LIMIT_EXCEEDED');
  // An employee must not be able to add money without the deposit permission.
  if (opening > 0 && !getEffectivePermissions(actor).includes(PERMISSIONS.PROCESS_DEPOSITS)) {
    throw ApiError.forbidden('You need the deposit permission to open an account with money', 'PERMISSION_DENIED');
  }

  let existingAccountQuery = BankAccount.exists({ customer: customer._id, type: data.type, currency: currency._id, isOpen: true });
  if (session) existingAccountQuery = existingAccountQuery.session(session);
  if (await existingAccountQuery) {
    throw ApiError.conflict('This customer already has an open account of this type and currency', 'DUPLICATE_ACCOUNT');
  }
  return { settings, customer, branch, currency, opening, type: data.type };
}

// Inserts the account (+ the opening-balance ledger row) inside a session. Retries on an account-number clash.
async function insertAccount(ctx, { actorId, actorRole, approvedBy, approvalRequest }) {
  const { customer, branch, currency, opening, type } = ctx;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await runInTransaction((session) => insertAccountInSession(ctx, { session, actorId, actorRole, approvedBy, approvalRequest }));
    } catch (err) {
      if (err.code === 11000 && err.keyPattern?.accountNumber) continue; // number collision: try a new one
      if (err.code === 11000 && err.keyPattern?.customer) throw ApiError.conflict('This customer already has an open account of this type and currency', 'DUPLICATE_ACCOUNT');
      throw err;
    }
  }
  throw new Error('Could not generate a unique account number');
}

// Used directly by the approval executor, which already owns the session.
async function insertAccountInSession(ctx, { session, actorId, actorRole, approvedBy, approvalRequest }) {
  const { customer, branch, currency, opening, type } = ctx;

  // Serialize account creation against currency deactivation / code / decimal changes.
  // Currency mutations use the same document in a transaction, so MongoDB detects a
  // write conflict instead of allowing stale currency rules to create an account.
  const currentCurrency = await Currency.findOneAndUpdate(
    {
      _id: currency._id,
      status: GENERIC_STATUS.ACTIVE,
      code: currency.code,
      decimals: currency.decimals,
    },
    { $inc: { accountCreationVersion: 1 } },
    { new: true, session, runValidators: true },
  );
  if (!currentCurrency) {
    const latestCurrency = await Currency.findById(currency._id).session(session);
    if (!latestCurrency) throw ApiError.notFound('Currency not found');
    if (latestCurrency.status !== GENERIC_STATUS.ACTIVE) {
      throw ApiError.conflict('This currency is inactive', 'CURRENCY_INACTIVE');
    }
    throw ApiError.conflict(
      'Currency settings changed while the account was being opened. Please try again.',
      'CURRENCY_CHANGED',
    );
  }
  const [acc] = await BankAccount.create(
    [{ accountNumber: generateAccountNumber(), customer: customer._id, branch: branch._id, currency: currency._id, type, balance: opening, openedBy: actorId }],
    { session }
  );
  if (opening > 0) {
    await Transaction.create(
      [{
        reference: generateTransactionReference(), type: 'deposit', direction: 'credit', account: acc._id, customer: customer._id,
        branch: branch._id, currency: currency._id, amount: opening, balanceAfter: opening, description: 'Opening balance',
        performedBy: actorId, performedByRole: actorRole, approvedBy, approvalRequest,
      }],
      { session }
    );
  }
  return acc;
}

async function afterAccountCreated(actor, customer, account, type, req) {
  await audit(actor, req, 'account.create', 'BankAccount', account._id, { customer: String(customer._id), type, openingBalance: account.balance });
  await notify(customer._id, {
    title: 'New account opened', message: `Your new ${type.replace('_', ' ')} account is ready.`, type: 'success',
    emailText: 'A new account was opened for you.',
  });
  if (customer.assignedEmployee && String(customer.assignedEmployee) !== String(actor._id)) {
    await notify(customer.assignedEmployee, { title: 'Account created', message: `An account was opened for ${customer.fullName}.` });
  }
}

async function createAccount(actor, data, req) {
  const ctx = await prepareAccount(actor, data);
  const { customer, currency, opening, settings } = ctx;

  // Maker-checker: an employee opening an account with a big balance needs an admin's approval.
  const threshold = settings.approvals.accountOpeningThreshold;
  if (actor.role === ROLES.EMPLOYEE && threshold > 0 && opening >= threshold) {
    if (await ApprovalRequest.exists({ type: 'account_opening', status: 'pending', customer: customer._id, 'payload.type': data.type, 'payload.currency': String(currency._id) })) {
      throw ApiError.conflict('An approval request for this account is already waiting', 'DUPLICATE_REQUEST');
    }
    return approvalService.createRequest({
      actor, type: 'account_opening',
      payload: { customer: String(customer._id), type: data.type, currency: String(currency._id), openingMinor: opening },
      summary: `Open a ${data.type.replace('_', ' ')} account for ${customer.fullName} with ${formatMinor(opening, currency)}`,
      customer: customer._id, branch: ctx.branch._id, amount: opening, currency: currency._id,
    }, req);
  }

  const account = await insertAccount(ctx, { actorId: actor._id, actorRole: actor.role });
  await afterAccountCreated(actor, customer, account, data.type, req);
  await account.populate(POPULATE);
  return presentAccount(account);
}

async function buildFilter(actor, q) {
  const filter = { ...branchScope(actor) };
  if (str(q.status)) filter.status = q.status;
  if (str(q.type)) filter.type = q.type;
  if (str(q.customer)) filter.customer = q.customer;
  if (str(q.currency)) filter.currency = q.currency;
  if (str(q.branch) && actor.role === ROLES.ADMIN) filter.branch = q.branch;

  const rx = searchRegex(q.search);
  if (rx) {
    // search by account number OR customer name / number / email (inside the actor's own scope)
    const people = await User.find({ role: ROLES.CUSTOMER, ...branchScope(actor), $or: [{ fullName: rx }, { customerNumber: rx }, { email: rx }] }).select('_id').limit(200);
    filter.$or = [{ accountNumber: new RegExp(escapeRegex(str(q.search))) }, { customer: { $in: people.map((p) => p._id) } }];
  }
  return filter;
}

async function listAccounts(actor, q) {
  const result = await paginate(BankAccount, await buildFilter(actor, q), q, {
    sortable: ['createdAt', 'balance', 'accountNumber', 'openedAt'], populate: POPULATE,
  });
  return { items: result.items.map(presentAccount), meta: result.meta };
}

async function getAccount(actor, { id }) {
  const account = await BankAccount.findById(id).populate(POPULATE);
  if (!account) throw ApiError.notFound('Account not found');
  assertBranchAccess(actor, account);
  return presentAccount(account);
}

async function setAccountStatus(actor, { id, status, reason }, req) {
  const account = await BankAccount.findById(id).populate(POPULATE);
  if (!account) throw ApiError.notFound('Account not found');
  if (account.status === status) return presentAccount(account);

  if (status === ACCOUNT_STATUS.INACTIVE && account.balance > 0) {
    throw ApiError.conflict('Withdraw or move the balance before deactivating this account', 'ACCOUNT_HAS_BALANCE');
  }
  if (status === ACCOUNT_STATUS.ACTIVE) {
    const customer = await User.findById(account.customer._id).select('status');
    if (customer.status !== USER_STATUS.ACTIVE) throw ApiError.conflict('The customer is inactive', 'CUSTOMER_INACTIVE');
  }

  const before = account.status;
  account.status = status;
  account.statusReason = status === ACCOUNT_STATUS.ACTIVE ? undefined : reason;
  try {
    await account.save();
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('The customer already has another open account of this type and currency', 'DUPLICATE_ACCOUNT');
    throw err;
  }
  await audit(actor, req, `account.${status}`, 'BankAccount', id, { from: before, to: status, reason });
  await notify(account.customer._id, { title: 'Account status changed', message: `Your account is now ${status}.`, type: 'warning', emailText: `The status of one of your accounts changed to ${status}. If you have questions, please contact the bank.` });
  return presentAccount(account);
}

module.exports = { prepareAccount, insertAccount, insertAccountInSession, afterAccountCreated, createAccount, listAccounts, getAccount, setAccountStatus, presentAccount, POPULATE };
