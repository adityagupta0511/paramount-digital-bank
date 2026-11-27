const User = require("../models/User");
const Branch = require("../models/Branch");
const BankAccount = require("../models/BankAccount");
const Transaction = require("../models/Transaction");
const Transfer = require("../models/Transfer");
const Currency = require("../models/Currency");
const settingsService = require("./settings.service");
const pdf = require("./pdf.service");
const { fromMinor } = require("../utils/money");
const { toCsv } = require("../utils/csv");
const { dateRange, str } = require("../utils/pagination");
const { ROLES } = require("../constants/roles");

const MAX_ROWS = 5000; // an export never grows without limit
const KINDS = [
  "transactions",
  "deposits",
  "withdrawals",
  "transfers",
  "daily",
  "monthly",
  "accounts",
  "customers",
  "employees",
  "branches",
];
const iso = (d) =>
  d ? new Date(d).toISOString().replace("T", " ").slice(0, 19) : "";
const col = (key, label, weight = 1, align) => ({ key, label, weight, align });

async function currencyMap() {
  return Object.fromEntries(
    (await Currency.find()).map((c) => [String(c._id), c]),
  );
}
const fmt = (cur, n) => fromMinor(n, cur?.decimals ?? 2);

// ---------- builders: each returns { title, columns, rows, summaryLines, truncated } ----------
async function transactionsReport(q, fixedType) {
  const cur = await currencyMap();
  const filter = { ...dateRange(q) };
  if (fixedType) filter.type = fixedType;
  else if (str(q.type)) filter.type = q.type;
  if (str(q.branch)) filter.branch = q.branch;
  if (str(q.status)) filter.status = q.status;

  const [found, groups] = await Promise.all([
    Transaction.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(MAX_ROWS + 1)
      .populate("account", "accountNumber")
      .populate("branch", "name")
      .populate("performedBy", "fullName"),
    Transaction.aggregate([
      { $match: filter },
      {
        $group: {
          _id: { type: "$type", currency: "$currency" },
          count: { $sum: 1 },
          total: { $sum: "$amount" },
        },
      },
      { $sort: { "_id.type": 1 } },
    ]),
  ]);
  const truncated = found.length > MAX_ROWS;
  const rows = (truncated ? found.slice(0, MAX_ROWS) : found).map((t) => {
    const c = cur[String(t.currency)];
    return {
      date: iso(t.createdAt),
      reference: t.reference,
      type: t.type,
      direction: t.direction,
      account: t.account?.accountNumber,
      branch: t.branch?.name,
      currency: c?.code,
      amount: fmt(c, t.amount),
      balanceAfter: fmt(c, t.balanceAfter),
      description: t.description || "",
      processedBy: t.performedBy?.fullName || "",
    };
  });
  return {
    title: fixedType
      ? `${fixedType === "deposit" ? "Deposit" : "Withdrawal"} Report`
      : "Transaction Report",
    columns: [
      col("date", "Date", 1.6),
      col("reference", "Reference", 2.2),
      col("type", "Type", 1.3),
      col("direction", "Dir", 0.8),
      col("account", "Account", 1.5),
      col("branch", "Branch", 1.3),
      col("currency", "Cur", 0.7),
      col("amount", "Amount", 1.1, "right"),
      col("balanceAfter", "Balance after", 1.2, "right"),
      col("description", "Description", 1.8),
      col("processedBy", "Processed by", 1.4),
    ],
    rows,
    truncated,
    summaryLines: groups.map((g) => [
      `${g._id.type} (${cur[String(g._id.currency)]?.code})`,
      `${g.count} transactions, total ${fmt(cur[String(g._id.currency)], g.total)}`,
    ]),
  };
}

async function transfersReport(q) {
  const cur = await currencyMap();
  const filter = { ...dateRange(q) };
  if (str(q.status)) filter.status = q.status;
  if (str(q.branch))
    filter.$or = [{ fromBranch: q.branch }, { toBranch: q.branch }];
  const found = await Transfer.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(MAX_ROWS + 1)
    .populate("fromAccount", "accountNumber")
    .populate("toAccount", "accountNumber")
    .populate("customer", "fullName")
    .populate("receiverCustomer", "fullName");
  const truncated = found.length > MAX_ROWS;
  const rows = (truncated ? found.slice(0, MAX_ROWS) : found).map((t) => {
    const c = cur[String(t.currency)];
    return {
      date: iso(t.createdAt),
      reference: t.reference,
      from: t.fromAccount?.accountNumber,
      sender: t.customer?.fullName,
      to: t.toAccount?.accountNumber,
      receiver: t.receiverCustomer?.fullName,
      currency: c?.code,
      amount: fmt(c, t.amount),
      status: t.status,
      description: t.description || "",
    };
  });
  return {
    title: "Fund Transfer Report",
    truncated,
    rows,
    columns: [
      col("date", "Date", 1.6),
      col("reference", "Reference", 2.2),
      col("from", "From account", 1.5),
      col("sender", "Sender", 1.5),
      col("to", "To account", 1.5),
      col("receiver", "Receiver", 1.5),
      col("currency", "Cur", 0.7),
      col("amount", "Amount", 1.1, "right"),
      col("status", "Status", 1),
      col("description", "Description", 1.6),
    ],
    summaryLines: [],
  };
}

// daily / monthly summary: one row per period and currency
async function periodReport(q, kind) {
  const cur = await currencyMap();
  const match = { ...dateRange(q) };
  if (str(q.branch))
    match.branch = require("mongoose").Types.ObjectId.createFromHexString(
      q.branch,
    );
  const format = kind === "daily" ? "%Y-%m-%d" : "%Y-%m";
  const groups = await Transaction.aggregate([
    {
      $match: {
        ...match,
        type: {
          $in: [
            "deposit",
            "withdrawal",
            "transfer_debit",
            "reversal",
            "adjustment",
          ],
        },
      },
    },
    {
      $group: {
        _id: {
          p: { $dateToString: { format, date: "$createdAt" } },
          currency: "$currency",
          type: "$type",
        },
        count: { $sum: 1 },
        total: { $sum: "$amount" },
      },
    },
  ]);
  const map = new Map();
  for (const g of groups) {
    const key = `${g._id.p}|${g._id.currency}`;
    if (!map.has(key))
      map.set(key, {
        period: g._id.p,
        currency: cur[String(g._id.currency)]?.code,
        _cur: cur[String(g._id.currency)],
      });
    const row = map.get(key);
    const name = {
      deposit: "deposit",
      withdrawal: "withdrawal",
      transfer_debit: "transfer",
      reversal: "reversal",
      adjustment: "adjustment",
    }[g._id.type];
    row[`${name}Count`] = g.count;
    row[`${name}Volume`] = fmt(row._cur, g.total);
  }
  const all = [...map.values()].sort(
    (a, b) =>
      (a.period < b.period ? 1 : -1) ||
      String(a.currency).localeCompare(b.currency),
  );
  const truncated = all.length > MAX_ROWS;
  const rows = all
    .slice(0, MAX_ROWS)
    .map(({ _cur, ...r }) => ({
      depositCount: 0,
      depositVolume: "0",
      withdrawalCount: 0,
      withdrawalVolume: "0",
      transferCount: 0,
      transferVolume: "0",
      reversalCount: 0,
      reversalVolume: "0",
      adjustmentCount: 0,
      adjustmentVolume: "0",
      ...r,
    }));
  return {
    title:
      kind === "daily"
        ? "Daily Transaction Report"
        : "Monthly Transaction Report",
    truncated,
    rows,
    summaryLines: [],
    columns: [
      col("period", kind === "daily" ? "Day" : "Month", 1.2),
      col("currency", "Cur", 0.7),
      col("depositCount", "Deposits", 0.9, "right"),
      col("depositVolume", "Deposit vol.", 1.2, "right"),
      col("withdrawalCount", "Withdrawals", 1, "right"),
      col("withdrawalVolume", "Withdrawal vol.", 1.3, "right"),
      col("transferCount", "Transfers", 0.9, "right"),
      col("transferVolume", "Transfer vol.", 1.2, "right"),
      col("reversalCount", "Reversals", 0.9, "right"),
      col("adjustmentCount", "Adjust.", 0.8, "right"),
    ],
  };
}

async function accountsReport(q) {
  const cur = await currencyMap();
  const filter = { ...dateRange(q, "openedAt") };
  if (str(q.status)) filter.status = q.status;
  if (str(q.branch)) filter.branch = q.branch;
  if (str(q.type)) filter.type = q.type;
  const [found, byStatus] = await Promise.all([
    BankAccount.find(filter)
      .sort({ openedAt: -1, _id: -1 })
      .limit(MAX_ROWS + 1)
      .populate("customer", "fullName customerNumber")
      .populate("branch", "name"),
    BankAccount.aggregate([
      { $match: filter },
      {
        $group: {
          _id: { status: "$status", currency: "$currency" },
          count: { $sum: 1 },
          balance: { $sum: "$balance" },
        },
      },
    ]),
  ]);
  const truncated = found.length > MAX_ROWS;
  const rows = (truncated ? found.slice(0, MAX_ROWS) : found).map((a) => {
    const c = cur[String(a.currency)];
    return {
      accountNumber: a.accountNumber,
      customer: a.customer?.fullName,
      customerNumber: a.customer?.customerNumber,
      branch: a.branch?.name,
      type: a.type,
      currency: c?.code,
      balance: fmt(c, a.balance),
      status: a.status,
      openedAt: iso(a.openedAt),
    };
  });
  return {
    title: "Account Report",
    truncated,
    rows,
    columns: [
      col("accountNumber", "Account", 1.6),
      col("customer", "Customer", 1.8),
      col("customerNumber", "Cust. no.", 1.3),
      col("branch", "Branch", 1.4),
      col("type", "Type", 1.2),
      col("currency", "Cur", 0.7),
      col("balance", "Balance", 1.3, "right"),
      col("status", "Status", 1),
      col("openedAt", "Opened", 1.6),
    ],
    summaryLines: byStatus.map((g) => [
      `${g._id.status} (${cur[String(g._id.currency)]?.code})`,
      `${g.count} accounts, balance ${fmt(cur[String(g._id.currency)], g.balance)}`,
    ]),
  };
}

async function customersReport(q) {
  const filter = { role: ROLES.CUSTOMER, ...dateRange(q) };
  if (str(q.status)) filter.status = q.status;
  if (str(q.branch)) filter.branch = q.branch;
  const found = await User.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(MAX_ROWS + 1)
    .populate("branch", "name");
  const truncated = found.length > MAX_ROWS;
  const users = truncated ? found.slice(0, MAX_ROWS) : found;
  const counts = await BankAccount.aggregate([
    { $match: { customer: { $in: users.map((u) => u._id) } } },
    { $group: { _id: "$customer", n: { $sum: 1 } } },
  ]);
  const byId = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  return {
    title: "Customer Report",
    truncated,
    summaryLines: [],
    rows: users.map((u) => ({
      customerNumber: u.customerNumber,
      fullName: u.fullName,
      email: u.email,
      phone: u.phone || "",
      branch: u.branch?.name,
      status: u.status,
      accounts: byId[String(u._id)] || 0,
      registeredAt: iso(u.createdAt),
    })),
    columns: [
      col("customerNumber", "Cust. no.", 1.3),
      col("fullName", "Name", 1.8),
      col("email", "Email", 2.2),
      col("phone", "Phone", 1.4),
      col("branch", "Branch", 1.3),
      col("status", "Status", 1),
      col("accounts", "Accounts", 0.9, "right"),
      col("registeredAt", "Registered", 1.6),
    ],
  };
}

async function employeesReport(q) {
  const filter = { role: ROLES.EMPLOYEE, ...dateRange(q) };
  if (str(q.status)) filter.status = q.status;
  if (str(q.branch)) filter.branch = q.branch;
  const found = await User.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(MAX_ROWS + 1)
    .populate("branch", "name");
  const truncated = found.length > MAX_ROWS;
  const users = truncated ? found.slice(0, MAX_ROWS) : found;
  const counts = await Transaction.aggregate([
    { $match: { performedBy: { $in: users.map((u) => u._id) } } },
    { $group: { _id: "$performedBy", n: { $sum: 1 } } },
  ]);
  const byId = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  return {
    title: "Employee Report",
    truncated,
    summaryLines: [],
    rows: users.map((u) => ({
      employeeCode: u.employeeCode,
      fullName: u.fullName,
      email: u.email,
      branch: u.branch?.name,
      designation: u.designation || "",
      status: u.status,
      permissions: u.permissions.length,
      transactions: byId[String(u._id)] || 0,
      lastLogin: iso(u.lastLoginAt),
      createdAt: iso(u.createdAt),
    })),
    columns: [
      col("employeeCode", "Code", 1.1),
      col("fullName", "Name", 1.7),
      col("email", "Email", 2.1),
      col("branch", "Branch", 1.2),
      col("designation", "Role", 1.2),
      col("status", "Status", 0.9),
      col("permissions", "Perms", 0.7, "right"),
      col("transactions", "Txns", 0.7, "right"),
      col("lastLogin", "Last login", 1.5),
    ],
  };
}

async function branchesReport(q) {
  const cur = await currencyMap();
  const bf = str(q.branch) ? { _id: q.branch } : {};
  if (str(q.status)) bf.status = q.status;
  const branches = await Branch.find(bf).sort({ name: 1 }).limit(MAX_ROWS);
  const ids = branches.map((b) => b._id);
  const range = dateRange(q);
  const [emps, custs, accs, led] = await Promise.all([
    User.aggregate([
      { $match: { role: ROLES.EMPLOYEE, branch: { $in: ids } } },
      { $group: { _id: "$branch", n: { $sum: 1 } } },
    ]),
    User.aggregate([
      { $match: { role: ROLES.CUSTOMER, branch: { $in: ids } } },
      { $group: { _id: "$branch", n: { $sum: 1 } } },
    ]),
    BankAccount.aggregate([
      { $match: { branch: { $in: ids } } },
      {
        $group: {
          _id: { b: "$branch", c: "$currency" },
          n: { $sum: 1 },
          balance: { $sum: "$balance" },
        },
      },
    ]),
    Transaction.aggregate([
      {
        $match: {
          branch: { $in: ids },
          type: { $in: ["deposit", "withdrawal"] },
          ...range,
        },
      },
      {
        $group: {
          _id: { b: "$branch", t: "$type", c: "$currency" },
          total: { $sum: "$amount" },
        },
      },
    ]),
  ]);
  const n = (list, id) =>
    list.find((x) => String(x._id) === String(id))?.n || 0;
  const join = (items) =>
    items
      .map((i) => `${cur[String(i.c)]?.code} ${fmt(cur[String(i.c)], i.v)}`)
      .join("; ") || "0";
  return {
    title: "Branch Report",
    truncated: false,
    summaryLines: [],
    rows: branches.map((b) => {
      const mine = accs.filter((a) => String(a._id.b) === String(b._id));
      const l = (type) =>
        led
          .filter((r) => String(r._id.b) === String(b._id) && r._id.t === type)
          .map((r) => ({ c: r._id.c, v: r.total }));
      return {
        code: b.code,
        name: b.name,
        status: b.status,
        employees: n(emps, b._id),
        customers: n(custs, b._id),
        accounts: mine.reduce((t, a) => t + a.n, 0),
        balances: join(mine.map((a) => ({ c: a._id.c, v: a.balance }))),
        deposits: join(l("deposit")),
        withdrawals: join(l("withdrawal")),
      };
    }),
    columns: [
      col("code", "Code", 0.8),
      col("name", "Branch", 1.5),
      col("status", "Status", 0.8),
      col("employees", "Emp.", 0.6, "right"),
      col("customers", "Cust.", 0.6, "right"),
      col("accounts", "Accts", 0.6, "right"),
      col("balances", "Balances", 1.8),
      col("deposits", "Deposits", 1.8),
      col("withdrawals", "Withdrawals", 1.8),
    ],
  };
}

async function build(kind, q) {
  switch (kind) {
    case "transactions":
      return transactionsReport(q);
    case "deposits":
      return transactionsReport(q, "deposit");
    case "withdrawals":
      return transactionsReport(q, "withdrawal");
    case "transfers":
      return transfersReport(q);
    case "daily":
    case "monthly":
      return periodReport(q, kind);
    case "accounts":
      return accountsReport(q);
    case "customers":
      return customersReport(q);
    case "employees":
      return employeesReport(q);
    case "branches":
      return branchesReport(q);
    default:
      throw new Error("Unknown report");
  }
}

async function filterText(q) {
  const parts = [];
  if (q.from) parts.push(`from ${String(q.from).slice(0, 10)}`);
  if (q.to) parts.push(`to ${String(q.to).slice(0, 10)}`);
  if (str(q.branch))
    parts.push(
      `branch: ${(await Branch.findById(q.branch))?.name || q.branch}`,
    );
  if (str(q.type)) parts.push(`type: ${q.type}`);
  if (str(q.status)) parts.push(`status: ${q.status}`);
  return parts.join(", ");
}

// format: json (paged) | csv | pdf
async function runReport(actor, { kind, format = "json", ...q }) {
  const report = await build(kind, q);
  const branding = (await settingsService.getSettings()).branding;
  const meta = {
    generatedAt: new Date().toISOString(),
    filterText: await filterText(q),
    bankName: branding.bankName,
  };

  if (format === "csv")
    return {
      format,
      filename: `${kind}-report.csv`,
      body: toCsv(report.columns, report.rows),
    };
  if (format === "pdf") {
    const body = await pdf.reportPdf({
      ...report,
      ...meta,
      summaryLines: report.summaryLines,
    });
    return { format, filename: `${kind}-report.pdf`, body };
  }
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(500, Math.max(1, parseInt(q.limit, 10) || 100));
  return {
    format: "json",
    body: {
      title: report.title,
      generatedAt: meta.generatedAt,
      filters: meta.filterText,
      columns: report.columns.map(({ key, label }) => ({ key, label })),
      summary: report.summaryLines.map(([label, value]) => ({ label, value })),
      rows: report.rows.slice((page - 1) * limit, page * limit),
      meta: {
        page,
        limit,
        total: report.rows.length,
        totalPages: Math.max(1, Math.ceil(report.rows.length / limit)),
        truncated: report.truncated,
        maxRows: MAX_ROWS,
      },
    },
  };
}

module.exports = { KINDS, runReport };
