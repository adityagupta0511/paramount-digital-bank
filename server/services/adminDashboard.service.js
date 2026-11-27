const User = require("../models/User");
const Branch = require("../models/Branch");
const BankAccount = require("../models/BankAccount");
const Transaction = require("../models/Transaction");
const Transfer = require("../models/Transfer");
const Currency = require("../models/Currency");
const ApprovalRequest = require("../models/ApprovalRequest");
const transactionService = require("./transaction.service");
const { fromMinor } = require("../utils/money");
const { ROLES } = require("../constants/roles");

async function currencyMap() {
  const list = await Currency.find();
  return Object.fromEntries(list.map((c) => [String(c._id), c]));
}
const money = (cur, minor) => ({
  currency: cur?.code,
  amount: minor,
  formatted: `${cur?.symbol || ""}${fromMinor(minor, cur?.decimals ?? 2)}`,
});

/**
 * Real numbers from the database. Money is always grouped PER CURRENCY (different currencies are never added together).
 * Definitions: "deposits/withdrawals" = ledger rows of that type. "transfers" = completed transfer records (each counted once,
 * not as two ledger legs). "volume" = deposits + withdrawals + transfers. Reversals are shown separately.
 */
async function adminDashboard() {
  const cur = await currencyMap();
  const months = 12;
  const since = new Date();
  since.setUTCMonth(since.getUTCMonth() - (months - 1), 1);
  since.setUTCHours(0, 0, 0, 0);

  const [
    customers,
    employees,
    branches,
    accountStatus,
    pendingApprovals,
    ledgerTotals,
    transferTotals,
    accountTypes,
    perBranchAccounts,
    perBranchCustomers,
    perBranchEmployees,
    perBranchLedger,
    monthlyLedger,
    monthlyTransfers,
    recent,
  ] = await Promise.all([
    User.countDocuments({ role: ROLES.CUSTOMER }),
    User.countDocuments({ role: ROLES.EMPLOYEE }),
    Branch.find().sort({ name: 1 }),
    BankAccount.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    ApprovalRequest.countDocuments({ status: "pending" }),
    Transaction.aggregate([
      {
        $group: {
          _id: { type: "$type", currency: "$currency" },
          count: { $sum: 1 },
          total: { $sum: "$amount" },
        },
      },
    ]),
    Transfer.aggregate([
      { $match: { status: "completed" } },
      {
        $group: {
          _id: "$currency",
          count: { $sum: 1 },
          total: { $sum: "$amount" },
        },
      },
    ]),
    BankAccount.aggregate([
      {
        $group: {
          _id: { type: "$type", currency: "$currency" },
          count: { $sum: 1 },
          balance: { $sum: "$balance" },
        },
      },
    ]),
    BankAccount.aggregate([
      {
        $group: {
          _id: { branch: "$branch", currency: "$currency" },
          count: { $sum: 1 },
          balance: { $sum: "$balance" },
        },
      },
    ]),
    User.aggregate([
      { $match: { role: ROLES.CUSTOMER } },
      { $group: { _id: "$branch", count: { $sum: 1 } } },
    ]),
    User.aggregate([
      { $match: { role: ROLES.EMPLOYEE } },
      { $group: { _id: "$branch", count: { $sum: 1 } } },
    ]),
    Transaction.aggregate([
      { $match: { type: { $in: ["deposit", "withdrawal"] } } },
      {
        $group: {
          _id: { branch: "$branch", type: "$type", currency: "$currency" },
          total: { $sum: "$amount" },
        },
      },
    ]),
    Transaction.aggregate([
      {
        $match: {
          createdAt: { $gte: since },
          type: { $in: ["deposit", "withdrawal", "reversal", "adjustment"] },
        },
      },
      {
        $group: {
          _id: {
            month: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            type: "$type",
            currency: "$currency",
          },
          count: { $sum: 1 },
          total: { $sum: "$amount" },
        },
      },
    ]),
    Transfer.aggregate([
      { $match: { createdAt: { $gte: since }, status: "completed" } },
      {
        $group: {
          _id: {
            month: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            currency: "$currency",
          },
          count: { $sum: 1 },
          total: { $sum: "$amount" },
        },
      },
    ]),
    transactionService.listTransactions({ role: ROLES.ADMIN }, { limit: 10 }),
  ]);

  const status = Object.fromEntries(accountStatus.map((s) => [s._id, s.count]));
  const ledger = (type) =>
    ledgerTotals
      .filter((r) => r._id.type === type)
      .map((r) => ({
        ...money(cur[String(r._id.currency)], r.total),
        count: r.count,
      }));
  const transfers = transferTotals.map((r) => ({
    ...money(cur[String(r._id)], r.total),
    count: r.count,
  }));

  // volume per currency = deposits + withdrawals + transfers
  const vol = {};
  const addVol = (c, n) => {
    vol[String(c)] = (vol[String(c)] || 0) + n;
  };
  ledgerTotals
    .filter((r) => ["deposit", "withdrawal"].includes(r._id.type))
    .forEach((r) => addVol(r._id.currency, r.total));
  transferTotals.forEach((r) => addVol(r._id, r.total));
  const txCount =
    ledgerTotals
      .filter((r) => ["deposit", "withdrawal"].includes(r._id.type))
      .reduce((t, r) => t + r.count, 0) +
    transferTotals.reduce((t, r) => t + r.count, 0);

  const bCount = (list, id) =>
    list.find((x) => String(x._id) === String(id))?.count || 0;
  const branchStats = branches.map((b) => ({
    branch: b._id,
    code: b.code,
    name: b.name,
    status: b.status,
    customers: bCount(perBranchCustomers, b._id),
    employees: bCount(perBranchEmployees, b._id),
    accounts: perBranchAccounts
      .filter((r) => String(r._id.branch) === String(b._id))
      .reduce((t, r) => t + r.count, 0),
    balances: perBranchAccounts
      .filter((r) => String(r._id.branch) === String(b._id))
      .map((r) => money(cur[String(r._id.currency)], r.balance)),
    deposits: perBranchLedger
      .filter(
        (r) =>
          String(r._id.branch) === String(b._id) && r._id.type === "deposit",
      )
      .map((r) => money(cur[String(r._id.currency)], r.total)),
    withdrawals: perBranchLedger
      .filter(
        (r) =>
          String(r._id.branch) === String(b._id) && r._id.type === "withdrawal",
      )
      .map((r) => money(cur[String(r._id.currency)], r.total)),
  }));

  const monthSet = [
    ...new Set([
      ...monthlyLedger.map((r) => r._id.month),
      ...monthlyTransfers.map((r) => r._id.month),
    ]),
  ].sort();
  const monthlyTransactions = monthSet.map((month) => ({
    month,
    items: [
      ...monthlyLedger
        .filter((r) => r._id.month === month)
        .map((r) => ({
          type: r._id.type,
          count: r.count,
          ...money(cur[String(r._id.currency)], r.total),
        })),
      ...monthlyTransfers
        .filter((r) => r._id.month === month)
        .map((r) => ({
          type: "transfer",
          count: r.count,
          ...money(cur[String(r._id.currency)], r.total),
        })),
    ],
  }));

  const currencySummaries = Object.values(cur).map((c) => {
    const id = String(c._id);
    const get = (type) =>
      ledgerTotals.find(
        (r) => String(r._id.currency) === id && r._id.type === type,
      );
    const tr = transferTotals.find((r) => String(r._id) === id);
    const accs = accountTypes.filter((r) => String(r._id.currency) === id);
    return {
      currency: c.code,
      accounts: accs.reduce((t, r) => t + r.count, 0),
      totalBalance: money(
        c,
        accs.reduce((t, r) => t + r.balance, 0),
      ),
      deposits: money(c, get("deposit")?.total || 0),
      withdrawals: money(c, get("withdrawal")?.total || 0),
      transfers: money(c, tr?.total || 0),
    };
  });

  return {
    totals: {
      customers,
      employees,
      branches: branches.length,
      accounts: Object.values(status).reduce((t, n) => t + n, 0),
      activeAccounts: status.active || 0,
      frozenAccounts: status.frozen || 0,
      inactiveAccounts: status.inactive || 0,
      pendingApprovals,
      transactionCount: txCount,
    },
    deposits: ledger("deposit"),
    withdrawals: ledger("withdrawal"),
    transfers,
    reversals: ledger("reversal"),
    adjustments: ledger("adjustment"),
    transactionVolume: Object.entries(vol).map(([id, total]) =>
      money(cur[id], total),
    ),
    recentTransactions: recent.items,
    branchStats,
    monthlyTransactions,
    accountTypeDistribution: accountTypes.map((r) => ({
      type: r._id.type,
      count: r.count,
      balance: money(cur[String(r._id.currency)], r.balance),
    })),
    currencySummaries,
    generatedAt: new Date(),
  };
}

module.exports = { adminDashboard };
