const Currency = require("../models/Currency");
const BankAccount = require("../models/BankAccount");
const ApiError = require("../utils/ApiError");
const pick = require("../utils/pick");
const audit = require("./audit.helpers");
const { runInTransaction } = require("../utils/db");
const { str } = require("../utils/pagination");
const { GENERIC_STATUS } = require("../constants/statuses");
const { CURRENCY_FIELDS } = require("../validators/currency.validator");

async function getOrThrow(id, session) {
  let query = Currency.findById(id);
  if (session) query = query.session(session);
  const currency = await query;
  if (!currency) throw ApiError.notFound("Currency not found");
  return currency;
}

function isDefaultIndexConflict(error) {
  return error?.code === 11000 &&
    (error.keyPattern?.isDefault || /isDefault_1/.test(error.message || ""));
}

async function createCurrency(actor, data, req) {
  const doc = pick(data, CURRENCY_FIELDS);
  if (doc.exchangeRate !== undefined) doc.rateUpdatedAt = new Date();

  let currency;
  try {
    currency = await runInTransaction(async (session) => {
      const isFirst = (await Currency.countDocuments({}).session(session)) === 0;
      const [created] = await Currency.create(
        [{ ...doc, isDefault: isFirst }],
        { session },
      );
      return created;
    });
  } catch (error) {
    // Two concurrent first-currency requests can both observe an empty collection.
    // The unique partial index chooses one default; the other request is retried as non-default.
    if (!isDefaultIndexConflict(error)) throw error;
    [currency] = await Currency.create([{ ...doc, isDefault: false }]);
  }

  await audit(actor, req, "currency.create", "Currency", currency._id, {
    code: currency.code,
  });
  return currency;
}

async function listCurrencies(_actor, q) {
  const filter = {};
  if (str(q.status)) filter.status = q.status;
  return Currency.find(filter).sort({ isDefault: -1, code: 1 });
}

async function getCurrency(_actor, { id }) {
  return getOrThrow(id);
}

async function updateCurrency(actor, { id, ...data }, req) {
  const changes = pick(data, CURRENCY_FIELDS);
  if (changes.exchangeRate !== undefined) changes.rateUpdatedAt = new Date();

  const currency = await runInTransaction(async (session) => {
    const current = await getOrThrow(id, session);
    const touchesMoney =
      (changes.decimals !== undefined && changes.decimals !== current.decimals) ||
      (changes.code && changes.code !== current.code);

    if (touchesMoney && await BankAccount.exists({ currency: id }).session(session)) {
      throw ApiError.conflict(
        "Code and decimals cannot be changed once accounts use this currency",
        "CURRENCY_IN_USE",
      );
    }

    current.set(changes);
    await current.save({ session });
    return current;
  });

  await audit(actor, req, "currency.update", "Currency", id, {
    fields: Object.keys(changes),
  });
  return currency;
}

async function setCurrencyStatus(actor, { id, status }, req) {
  const currency = await runInTransaction(async (session) => {
    const current = await getOrThrow(id, session);
    if (status === GENERIC_STATUS.INACTIVE && current.isDefault) {
      throw ApiError.conflict(
        "The default currency cannot be deactivated. Set another default first.",
        "DEFAULT_CURRENCY",
      );
    }
    current.status = status;
    await current.save({ session });
    return current;
  });

  await audit(
    actor,
    req,
    `currency.${status === "active" ? "activate" : "deactivate"}`,
    "Currency",
    id,
  );
  return currency;
}

async function setDefaultCurrency(actor, { id }, req) {
  const currency = await runInTransaction(async (session) => {
    const current = await getOrThrow(id, session);
    if (current.status !== GENERIC_STATUS.ACTIVE) {
      throw ApiError.conflict(
        "Only an active currency can be the default",
        "CURRENCY_INACTIVE",
      );
    }

    await Currency.updateMany(
      { isDefault: true, _id: { $ne: id } },
      { $set: { isDefault: false } },
      { session },
    );
    const result = await Currency.updateOne(
      { _id: id, status: GENERIC_STATUS.ACTIVE },
      { $set: { isDefault: true } },
      { session },
    );
    if (result.matchedCount !== 1) {
      throw ApiError.conflict(
        "Only an active currency can be the default",
        "CURRENCY_INACTIVE",
      );
    }
    return getOrThrow(id, session);
  });

  await audit(actor, req, "currency.set_default", "Currency", id, {
    code: currency.code,
  });
  return currency;
}

module.exports = {
  createCurrency,
  listCurrencies,
  getCurrency,
  updateCurrency,
  setCurrencyStatus,
  setDefaultCurrency,
};
