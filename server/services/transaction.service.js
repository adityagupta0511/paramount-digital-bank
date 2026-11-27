const Transaction = require("../models/Transaction");
const BankAccount = require("../models/BankAccount");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const audit = require("./audit.helpers");
const settingsService = require("./settings.service");
const approvalService = require("./approval.service");
const { postEntry } = require("./ledger.service");
const { notify } = require("./notification.service");
const { runInTransaction } = require("../utils/db");
const { toMinor, formatMinor } = require("../utils/money");
const { branchScope, assertBranchAccess } = require("../utils/scope");

const {
  paginate,
  searchRegex,
  str,
  dateRange,
  escapeRegex,
} = require("../utils/pagination");

const { ROLES } = require("../constants/roles");

const {
  TRANSACTION_TYPE,
  ACCOUNT_STATUS,
  USER_STATUS,
} = require("../constants/statuses");

const POPULATE = [
  { path: "account", select: "accountNumber type" },
  { path: "counterAccount", select: "accountNumber" },
  { path: "customer", select: "fullName customerNumber" },
  { path: "currency", select: "code symbol decimals" },
  { path: "performedBy", select: "fullName role employeeCode" },
];

// Adds readable amounts and hides staff names from customers.
function presentTransaction(txn, viewerRole) {
  const o = txn.toJSON();

  o.amountFormatted = formatMinor(txn.amount, txn.currency);
  o.balanceAfterFormatted = formatMinor(txn.balanceAfter, txn.currency);

  if (viewerRole === ROLES.CUSTOMER && o.performedBy) {
    o.performedBy = { role: o.performedBy.role };
  }

  return o;
}

const loadForResponse = (id) => Transaction.findById(id).populate(POPULATE);

/**
 * Deposit or withdrawal on one account.
 *
 * - Runs in one MongoDB transaction.
 * - Balance and ledger update succeed together.
 * - Uses atomic balance updates.
 * - Idempotency-Key prevents duplicate money movement.
 */
async function processMoney(
  actor,
  { type, account: accountId, amount: rawAmount, description, idempotencyKey },
  req,
) {
  const isDeposit = type === TRANSACTION_TYPE.DEPOSIT;

  const account = await BankAccount.findById(accountId).populate("currency");

  if (!account) {
    throw ApiError.notFound("Account not found");
  }

  assertBranchAccess(actor, account);

  if (actor.role === ROLES.EMPLOYEE) {
    const isAssignedCustomer = await User.exists({
      _id: account.customer,
      role: ROLES.CUSTOMER,
      assignedEmployee: actor._id,
      branch: actor.branch,
    });

    if (!isAssignedCustomer) {
      throw ApiError.notFound("Account not found");
    }
  }

  const amount = toMinor(rawAmount, account.currency.decimals);

  if (amount < 1) {
    throw new ApiError(
      422,
      "Amount must be greater than zero",
      "INVALID_AMOUNT",
    );
  }

  // Check previously processed request.
  const replay = await findReplay(actor, idempotencyKey, {
    type,
    accountId,
    amount,
  });

  if (replay) return replay;

  const queuedBefore = await approvalService.findReplay(actor, idempotencyKey, {
    type,
    account: String(accountId),
    amount,
  });

  if (queuedBefore) return queuedBefore;

  const settings = await settingsService.getSettings();

  const limit = isDeposit
    ? settings.transactionLimits.maxPerDeposit
    : settings.transactionLimits.maxPerWithdrawal;

  if (amount > limit) {
    throw new ApiError(
      422,
      `Amount is above the limit allowed per ${
        isDeposit ? "deposit" : "withdrawal"
      }`,
      "LIMIT_EXCEEDED",
    );
  }

  const customer = await User.findById(account.customer).select("status");

  if (!customer || customer.status !== USER_STATUS.ACTIVE) {
    throw ApiError.conflict(
      "The account holder is inactive",
      "CUSTOMER_INACTIVE",
    );
  }

  // Maker-checker approval for large employee transactions.
  const threshold = isDeposit
    ? settings.approvals.depositThreshold
    : settings.approvals.withdrawalThreshold;

  if (actor.role === ROLES.EMPLOYEE && threshold > 0 && amount >= threshold) {
    if (account.status !== ACCOUNT_STATUS.ACTIVE) {
      throw ApiError.conflict(
        `This account is ${account.status}. Only active accounts can be used.`,
        "ACCOUNT_NOT_ACTIVE",
      );
    }

    if (
      !isDeposit &&
      account.balance < amount + settings.accountRules.minBalance
    ) {
      throw ApiError.conflict("Insufficient balance", "INSUFFICIENT_FUNDS");
    }

    return approvalService.createRequest(
      {
        actor,
        type,
        idempotencyKey,
        payload: {
          account: String(account._id),
          amount,
          description,
        },
        summary: `${
          isDeposit ? "Deposit" : "Withdrawal"
        } of ${formatMinor(amount, account.currency)} on account ${
          account.accountNumber
        }`,
        account: account._id,
        customer: account.customer,
        branch: account.branch,
        amount,
        currency: account.currency._id,
      },
      req,
    );
  }

  let txn;

  try {
    txn = await runInTransaction(async (session) => {
      const { txn: created } = await postEntry({
        session,
        account,
        direction: isDeposit ? "credit" : "debit",
        amount,
        type,
        description,
        performedBy: actor._id,
        performedByRole: actor.role,
        idempotencyKey,
        minBalance: isDeposit ? 0 : settings.accountRules.minBalance,
      });

      return created;
    });
  } catch (err) {
    // Handle simultaneous duplicate requests.
    if (
      err.code === 11000 &&
      err.keyPattern &&
      "idempotencyKey" in err.keyPattern
    ) {
      const again = await findReplay(actor, idempotencyKey, {
        type,
        accountId,
        amount,
      });

      if (again) return again;
    }

    throw err;
  }

  // Audit and notifications after successful transaction commit.
  await audit(actor, req, `transaction.${type}`, "Transaction", txn._id, {
    reference: txn.reference,
    account: String(account._id),
  });

  await notify(account.customer, {
    title: isDeposit ? "Deposit received" : "Withdrawal made",
    message: `${
      isDeposit ? "A deposit of" : "A withdrawal of"
    } ${formatMinor(amount, account.currency)} was processed. Reference: ${
      txn.reference
    }`,
    type: "success",
    emailText: `${
      isDeposit ? "A deposit" : "A withdrawal"
    } was processed on your account. Reference: ${txn.reference}.`,
  });

  const full = await loadForResponse(txn._id);

  return {
    transaction: presentTransaction(full, actor.role),
    replayed: false,
  };
}

// Find an earlier request with the same idempotency key.
async function findReplay(actor, idempotencyKey, { type, accountId, amount }) {
  const existing = await Transaction.findOne({
    performedBy: actor._id,
    idempotencyKey,
  }).populate(POPULATE);

  if (!existing) return null;

  const same =
    existing.type === type &&
    String(existing.account._id) === String(accountId) &&
    existing.amount === amount;

  if (!same) {
    throw ApiError.conflict(
      "This Idempotency-Key was already used for a different request",
      "IDEMPOTENCY_CONFLICT",
    );
  }

  return {
    transaction: presentTransaction(existing, actor.role),
    replayed: true,
  };
}

// Deposit operation.
const deposit = (actor, data, req) =>
  processMoney(
    actor,
    {
      ...data,
      type: TRANSACTION_TYPE.DEPOSIT,
      idempotencyKey: req.get("idempotency-key"),
    },
    req,
  );

// Withdrawal operation.
const withdraw = (actor, data, req) =>
  processMoney(
    actor,
    {
      ...data,
      type: TRANSACTION_TYPE.WITHDRAWAL,
      idempotencyKey: req.get("idempotency-key"),
    },
    req,
  );

// --------------------------------------------------
// TRANSACTION ACCESS CONTROL
// --------------------------------------------------

/**
 * Admin:
 *   All transactions.
 *
 * Employee:
 *   Only transactions belonging to assigned customers
 *   within their own branch.
 *
 * Customer:
 *   Only their own transactions.
 */
async function roleFilter(actor) {
  if (actor.role === ROLES.CUSTOMER) {
    return {
      customer: actor._id,
    };
  }

  // Admin gets all branches.
  // Employee is restricted to their own branch.
  const scope = branchScope(actor);

  if (actor.role === ROLES.EMPLOYEE) {
    const customers = await User.find({
      role: ROLES.CUSTOMER,
      assignedEmployee: actor._id,
      branch: actor.branch,
    }).select("_id");

    return {
      ...scope,
      customer: {
        $in: customers.map((customer) => customer._id),
      },
    };
  }

  return scope;
}

// Build transaction filters with role-based restrictions.
async function buildFilter(actor, q, fixed = {}) {
  const filter = {
    ...(await roleFilter(actor)),
    ...fixed,
  };

  const and = [];

  if (str(q.type) && !fixed.type) {
    filter.type = q.type;
  }

  if (str(q.direction)) {
    filter.direction = q.direction;
  }

  if (str(q.status)) {
    filter.status = q.status;
  }

  if (str(q.account)) {
    filter.account = q.account;
  }

  // Customer filter must never overwrite employee access scope.
  if (str(q.customer) && actor.role !== ROLES.CUSTOMER && !fixed.customer) {
    if (actor.role === ROLES.EMPLOYEE) {
      and.push({
        customer: q.customer,
      });
    } else {
      filter.customer = q.customer;
    }
  }

  // Only Admin can filter by branch.
  if (str(q.branch) && actor.role === ROLES.ADMIN) {
    filter.branch = q.branch;
  }

  Object.assign(filter, dateRange(q));

  // Search by reference, description or account number.
  const rx = searchRegex(q.search);

  if (rx) {
    const accountScope =
      actor.role === ROLES.CUSTOMER
        ? { customer: actor._id }
        : await roleFilter(actor);

    const accounts = await BankAccount.find({
      ...accountScope,
      accountNumber: new RegExp(escapeRegex(str(q.search))),
    })
      .select("_id")
      .limit(200);

    and.push({
      $or: [
        { reference: rx },
        { description: rx },
        {
          account: {
            $in: accounts.map((account) => account._id),
          },
        },
      ],
    });
  }

  if (and.length) {
    filter.$and = and;
  }

  return filter;
}

// Get filtered and paginated transactions.
async function listFiltered(actor, q, fixed = {}) {
  const filter = await buildFilter(actor, q, fixed);

  const result = await paginate(Transaction, filter, q, {
    sortable: ["createdAt", "amount"],
    populate: POPULATE,
  });

  return {
    items: result.items.map((transaction) =>
      presentTransaction(transaction, actor.role),
    ),
    meta: result.meta,
  };
}

// Get one transaction after checking the actor's access scope.
async function getTransaction(actor, { id }) {
  const scope = await roleFilter(actor);

  const txn = await Transaction.findOne({
    _id: id,
    ...scope,
  }).populate(POPULATE);

  if (!txn) {
    throw ApiError.notFound("Transaction not found");
  }

  return presentTransaction(txn, actor.role);
}

// Public transaction listing functions.
const listTransactions = (actor, query) => listFiltered(actor, query, {});

const listDeposits = (actor, query) =>
  listFiltered(actor, query, {
    type: TRANSACTION_TYPE.DEPOSIT,
  });

const listWithdrawals = (actor, query) =>
  listFiltered(actor, query, {
    type: TRANSACTION_TYPE.WITHDRAWAL,
  });

module.exports = {
  deposit,
  withdraw,
  listTransactions,
  listFiltered,
  getTransaction,
  listDeposits,
  listWithdrawals,
  presentTransaction,
  POPULATE,
};
