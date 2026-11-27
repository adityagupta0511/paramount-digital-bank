const mongoose = require("mongoose");
const Transfer = require("../models/Transfer");
const TransferUsage = require("../models/TransferUsage");
const BankAccount = require("../models/BankAccount");
const Beneficiary = require("../models/Beneficiary");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const audit = require("./audit.helpers");
const settingsService = require("./settings.service");
const { postEntry } = require("./ledger.service");
const { verifyPassword } = require("./reauth.service");
const { maskAccount, maskName } = require("./beneficiary.service");
const { notify } = require("./notification.service");
const { runInTransaction } = require("../utils/db");
const { toMinor, formatMinor } = require("../utils/money");
const { generateTransferReference } = require("../utils/generators");
const {
  paginate,
  searchRegex,
  str,
  dateRange,
} = require("../utils/pagination");
const { ROLES } = require("../constants/roles");
const {
  ACCOUNT_STATUS,
  USER_STATUS,
  TRANSACTION_TYPE,
} = require("../constants/statuses");

const POPULATE = [
  { path: "fromAccount", select: "accountNumber type" },
  { path: "toAccount", select: "accountNumber type" },
  { path: "currency", select: "code symbol decimals" },
  { path: "customer", select: "fullName customerNumber" },
  { path: "receiverCustomer", select: "fullName customerNumber" },
];

// What each viewer may see. A customer sees his own account in full and the OTHER side masked.
function presentTransfer(t, viewer) {
  const o = t.toJSON();
  o.amountFormatted = formatMinor(t.amount, t.currency);
  if (viewer.role === ROLES.CUSTOMER) {
    const isSender =
      String(t.customer._id || t.customer) === String(viewer._id);
    if (isSender) {
      o.toAccount = {
        ...o.toAccount,
        accountNumber: maskAccount(o.toAccount.accountNumber),
      };
      o.receiverCustomer = { fullName: maskName(o.receiverCustomer.fullName) };
      o.customer = { fullName: o.customer.fullName };
    } else {
      o.fromAccount = {
        ...o.fromAccount,
        accountNumber: maskAccount(o.fromAccount.accountNumber),
      };
      o.customer = { fullName: maskName(o.customer.fullName) };
      o.receiverCustomer = { fullName: o.receiverCustomer.fullName };
    }
    o.direction = isSender ? "sent" : "received";
    delete o.idempotencyKey;
    delete o.debitTransaction;
    delete o.creditTransaction;
    delete o.beneficiary;
  }
  return o;
}

/**
 * Customer-to-customer (or own-account) transfer.
 *  - ONE database transaction: daily-limit counter + debit + credit + ledger rows + transfer record.
 *    If anything fails, nothing is saved.
 *  - The sender can only pay a SAVED active beneficiary or one of his own other accounts.
 *  - Password re-check, Idempotency-Key, per-transfer and daily limits.
 */
async function createTransfer(actor, data, req) {
  const idempotencyKey = req.get("idempotency-key");
  await verifyPassword(actor._id, data.password);

  // ownership: the sender account MUST belong to the logged-in customer
  const from = await BankAccount.findOne({
    _id: data.fromAccount,
    customer: actor._id,
  }).populate("currency");
  if (!from) throw ApiError.notFound("Account not found");

  // receiver: a saved beneficiary of this customer, or his own other account
  let to;
  let beneficiary;
  if (data.beneficiary) {
    beneficiary = await Beneficiary.findOne({
      _id: data.beneficiary,
      owner: actor._id,
    });
    if (!beneficiary) throw ApiError.notFound("Beneficiary not found");
    if (beneficiary.status !== "active")
      throw ApiError.conflict(
        "This beneficiary was removed",
        "BENEFICIARY_INACTIVE",
      );
    if (beneficiary.activeFrom > new Date())
      throw ApiError.conflict(
        "This beneficiary is still in the security waiting period",
        "BENEFICIARY_NOT_READY",
      );
    to = await BankAccount.findById(beneficiary.account).populate("currency");
  } else {
    to = await BankAccount.findOne({
      _id: data.toAccount,
      customer: actor._id,
    }).populate("currency");
    if (!to) throw ApiError.notFound("Destination account not found");
  }
  if (!to) throw ApiError.notFound("Destination account not found");
  if (String(from._id) === String(to._id))
    throw new ApiError(
      422,
      "You cannot transfer to the same account",
      "SAME_ACCOUNT",
    );
  if (String(from.currency._id) !== String(to.currency._id))
    throw new ApiError(
      422,
      "Both accounts must use the same currency",
      "CURRENCY_MISMATCH",
    );
  if (from.status !== ACCOUNT_STATUS.ACTIVE)
    throw ApiError.conflict(
      `Your account is ${from.status}. Only active accounts can send money.`,
      "ACCOUNT_NOT_ACTIVE",
    );
  const receiver = await User.findById(to.customer).select("status");
  if (
    to.status !== ACCOUNT_STATUS.ACTIVE ||
    !receiver ||
    receiver.status !== USER_STATUS.ACTIVE
  ) {
    throw ApiError.conflict(
      "The receiving account cannot accept money right now",
      "RECEIVER_NOT_ACTIVE",
    );
  }

  const amount = toMinor(data.amount, from.currency.decimals);
  if (amount < 1)
    throw new ApiError(
      422,
      "Amount must be greater than zero",
      "INVALID_AMOUNT",
    );

  const replay = await findReplay(actor, idempotencyKey, { from, to, amount });
  if (replay) return replay;

  const { transactionLimits, accountRules } =
    await settingsService.getSettings();
  if (amount > transactionLimits.maxPerTransfer)
    throw new ApiError(
      422,
      "Amount is above the limit allowed per transfer",
      "LIMIT_EXCEEDED",
    );

  const day = new Date().toISOString().slice(0, 10); // UTC day
  await TransferUsage.updateOne(
    { customer: actor._id, day },
    { $setOnInsert: { total: 0 } },
    { upsert: true },
  ).catch((e) => {
    if (e.code !== 11000) throw e;
  });

  const reference = generateTransferReference();
  const transferId = new mongoose.Types.ObjectId();
  const description = data.description;

  let transfer;
  try {
    transfer = await runInTransaction(async (session) => {
      // 1. daily limit: atomic "add only if it still fits". Two parallel transfers cannot both pass.
      const usage = await TransferUsage.findOneAndUpdate(
        {
          customer: actor._id,
          day,
          total: { $lte: transactionLimits.maxDailyTransfer - amount },
        },
        { $inc: { total: amount } },
        { new: true, session },
      );
      if (!usage)
        throw new ApiError(
          422,
          "Daily transfer limit exceeded",
          "DAILY_LIMIT_EXCEEDED",
        );

      const base = {
        session,
        amount,
        description,
        performedBy: actor._id,
        performedByRole: actor.role,
        transferGroupId: String(transferId),
      };
      // 2. debit the sender (cannot go below zero)
      const debit = await postEntry({
        ...base,
        account: from,
        direction: "debit",
        type: TRANSACTION_TYPE.TRANSFER_DEBIT,
        reference: `${reference}-D`,
        minBalance: accountRules.minBalance,
      });
      // 3. credit the receiver
      let credit;
      try {
        credit = await postEntry({
          ...base,
          account: to,
          direction: "credit",
          type: TRANSACTION_TYPE.TRANSFER_CREDIT,
          reference: `${reference}-C`,
        });
      } catch (err) {
        if (err.code === "ACCOUNT_NOT_ACTIVE")
          throw ApiError.conflict(
            "The receiving account cannot accept money right now",
            "RECEIVER_NOT_ACTIVE",
          );
        throw err;
      }
      // 4. the transfer record
      const [created] = await Transfer.create(
        [
          {
            _id: transferId,
            reference,
            customer: actor._id,
            receiverCustomer: to.customer,
            fromAccount: from._id,
            toAccount: to._id,
            fromBranch: from.branch,
            toBranch: to.branch,
            beneficiary: beneficiary?._id,
            currency: from.currency._id,
            amount,
            description,
            debitTransaction: debit.txn._id,
            creditTransaction: credit.txn._id,
            idempotencyKey,
          },
        ],
        { session },
      );
      return created;
    });
  } catch (err) {
    // Same key sent twice at the same moment: the unique index lets only one through.
    if (
      err.code === 11000 &&
      err.keyPattern &&
      "idempotencyKey" in err.keyPattern
    ) {
      const again = await findReplay(actor, idempotencyKey, {
        from,
        to,
        amount,
      });
      if (again) return again;
    }
    throw err;
  }

  await audit(actor, req, "transfer.create", "Transfer", transfer._id, {
    reference,
    fromAccount: String(from._id),
    toAccount: String(to._id),
  });
  await notify(actor._id, {
    title: "Transfer sent",
    message: `You sent ${formatMinor(amount, from.currency)}. Reference: ${reference}`,
    type: "success",
    emailText: `A transfer was sent from your account. Reference: ${reference}.`,
  });
  if (String(to.customer) !== String(actor._id)) {
    await notify(to.customer, {
      title: "Money received",
      message: `You received ${formatMinor(amount, from.currency)}. Reference: ${reference}`,
      type: "success",
      emailText: `You received a transfer. Reference: ${reference}.`,
    });
  }

  const full = await Transfer.findById(transfer._id).populate(POPULATE);
  return { transfer: presentTransfer(full, actor), replayed: false };
}

async function findReplay(actor, idempotencyKey, { from, to, amount }) {
  const existing = await Transfer.findOne({
    customer: actor._id,
    idempotencyKey,
  }).populate(POPULATE);
  if (!existing) return null;
  const same =
    String(existing.fromAccount._id) === String(from._id) &&
    String(existing.toAccount._id) === String(to._id) &&
    existing.amount === amount;
  if (!same)
    throw ApiError.conflict(
      "This Idempotency-Key was already used for a different request",
      "IDEMPOTENCY_CONFLICT",
    );
  return { transfer: presentTransfer(existing, actor), replayed: true };
}

// ---------- reading ----------
function roleFilter(actor) {
  if (actor.role === ROLES.CUSTOMER)
    return { $or: [{ customer: actor._id }, { receiverCustomer: actor._id }] };
  if (actor.role === ROLES.ADMIN) return {};
  if (!actor.branch)
    throw ApiError.forbidden("You are not assigned to a branch", "NO_BRANCH");
  return { $or: [{ fromBranch: actor.branch }, { toBranch: actor.branch }] };
}

async function listTransfers(actor, q) {
  const filter = { $and: [roleFilter(actor)], ...dateRange(q) };
  if (str(q.status)) filter.status = q.status;
  if (str(q.account))
    filter.$and.push({
      $or: [{ fromAccount: q.account }, { toAccount: q.account }],
    });
  const rx = searchRegex(q.search);
  if (rx) filter.$and.push({ $or: [{ reference: rx }, { description: rx }] });
  const result = await paginate(Transfer, filter, q, {
    sortable: ["createdAt", "amount"],
    populate: POPULATE,
  });
  return {
    items: result.items.map((t) => presentTransfer(t, actor)),
    meta: result.meta,
  };
}

async function getTransfer(actor, { id }) {
  const t = await Transfer.findOne({
    _id: id,
    $and: [roleFilter(actor)],
  }).populate(POPULATE); // not yours = 404
  if (!t) throw ApiError.notFound("Transfer not found");
  return presentTransfer(t, actor);
}

module.exports = {
  createTransfer,
  listTransfers,
  getTransfer,
  presentTransfer,
  POPULATE,
};
