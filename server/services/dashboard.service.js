const mongoose = require('mongoose');
const User = require('../models/User');
const BankAccount = require('../models/BankAccount');
const Transaction = require('../models/Transaction');
const Currency = require('../models/Currency');
const Notification = require('../models/Notification');
const transactionService = require('./transaction.service');
const accountService = require('./account.service');
const { fromMinor } = require('../utils/money');
const { branchScope } = require('../utils/scope');
const { getEffectivePermissions, PERMISSIONS } = require('../constants/permissions');
const { ROLES } = require('../constants/roles');

const oid = (v) => new mongoose.Types.ObjectId(String(v));
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

// Turns [{_id: currencyId, count, total}] into [{currency:'USD', count, total, totalFormatted}]
async function withCurrencyCodes(rows) {
  const currencies = await Currency.find({ _id: { $in: rows.map((r) => r._id) } });
  const byId = Object.fromEntries(currencies.map((c) => [String(c._id), c]));
  return rows.map((r) => {
    const c = byId[String(r._id)];
    return { currency: c?.code, count: r.count, total: r.total, totalFormatted: `${c?.symbol || ''}${fromMinor(r.total, c?.decimals ?? 2)}` };
  });
}

async function todayTotals(match) {
  const rows = await Transaction.aggregate([
    { $match: { ...match, createdAt: { $gte: startOfToday() }, status: 'completed' } },
    { $group: { _id: '$currency', count: { $sum: 1 }, total: { $sum: '$amount' } } },
  ]);
  return withCurrencyCodes(rows);
}

async function employeeDashboard(actor) {
  const scope = branchScope(actor);
  const perms = getEffectivePermissions(actor);

  const [assignedCustomers, branchCustomers, accountsCreated, pendingAccounts, accountedCustomers] = await Promise.all([
    User.countDocuments({ role: ROLES.CUSTOMER, assignedEmployee: actor._id }),
    User.countDocuments({ role: ROLES.CUSTOMER, ...scope }),
    BankAccount.countDocuments({ openedBy: actor._id }),
    BankAccount.countDocuments({ ...scope, status: 'pending' }),
    BankAccount.distinct('customer', scope),
  ]);
  const customersWithoutAccounts = await User.countDocuments({ role: ROLES.CUSTOMER, status: 'active', ...scope, _id: { $nin: accountedCustomers } });

  const data = {
    assignedCustomers,
    branchCustomers,
    accountsCreated,
    todaysDeposits: perms.includes(PERMISSIONS.PROCESS_DEPOSITS) ? await todayTotals({ type: 'deposit', performedBy: actor._id }) : [],
    todaysWithdrawals: perms.includes(PERMISSIONS.PROCESS_WITHDRAWALS) ? await todayTotals({ type: 'withdrawal', performedBy: actor._id }) : [],
    pendingTasks: { customersWithoutAccounts, pendingAccounts },
    recentTransactions: [],
  };
  if (perms.includes(PERMISSIONS.VIEW_ASSIGNED_TRANSACTIONS)) {
    data.recentTransactions = (await transactionService.listTransactions(actor, { limit: 5 })).items;
  }
  return data;
}

async function customerDashboard(actor) {
  const customerId = oid(actor._id);
  const since = new Date();
  since.setMonth(since.getMonth() - 5, 1);
  since.setHours(0, 0, 0, 0);

  const [accounts, recent, monthlyRows, unread] = await Promise.all([
    BankAccount.find({ customer: actor._id }).populate(accountService.POPULATE).sort({ createdAt: 1 }),
    transactionService.listTransactions(actor, { limit: 5 }),
    Transaction.aggregate([
      { $match: { customer: customerId, status: 'completed', createdAt: { $gte: since } } },
      { $group: { _id: { month: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, direction: '$direction', currency: '$currency' }, total: { $sum: '$amount' } } },
      { $sort: { '_id.month': 1 } },
    ]),
    Notification.countDocuments({ user: actor._id, isRead: false }),
  ]);

  const currencies = await Currency.find({ _id: { $in: [...new Set(monthlyRows.map((r) => String(r._id.currency)))] } });
  const code = Object.fromEntries(currencies.map((c) => [String(c._id), c.code]));
  const monthly = monthlyRows.map((r) => ({ month: r._id.month, currency: code[String(r._id.currency)], type: r._id.direction === 'credit' ? 'income' : 'expense', total: r.total }));

  const totals = {};
  accounts.filter((a) => a.status !== 'inactive').forEach((a) => {
    const k = a.currency.code;
    totals[k] = (totals[k] || 0) + a.balance;
  });

  return {
    accounts: accounts.map(accountService.presentAccount),
    totalBalances: Object.entries(totals).map(([currency, total]) => ({ currency, total })),
    recentTransactions: recent.items,
    monthly, // income + expense per month, last 6 months, in minor units
    unreadNotifications: unread,
  };
}

module.exports = { employeeDashboard, customerDashboard };
