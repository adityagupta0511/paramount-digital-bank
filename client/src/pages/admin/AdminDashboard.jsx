import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  Wallet,
  UserCog,
  Building2,
  Activity,
  ShieldCheck,
  Snowflake,
  Clock,
  ArrowLeftRight,
  RefreshCw,
  ChartNoAxesCombined,
  PieChart,
  ReceiptText,
  CalendarDays,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";
import api from "../../services/api";

const statistics = [
  { title: "Total Customers", key: "customers", icon: Users, color: "bg-amber-50 text-amber-600" },
  { title: "Total Employees", key: "employees", icon: UserCog, color: "bg-purple-50 text-purple-600" },
  { title: "Total Accounts", key: "accounts", icon: Wallet, color: "bg-amber-50 text-amber-600" },
  { title: "Active Accounts", key: "activeAccounts", icon: ShieldCheck, color: "bg-green-50 text-green-600" },
  { title: "Inactive Accounts", key: "inactiveAccounts", icon: Activity, color: "bg-orange-50 text-orange-600" },
  { title: "Frozen Accounts", key: "frozenAccounts", icon: Snowflake, color: "bg-amber-50 text-amber-600" },
  { title: "Total Branches", key: "branches", icon: Building2, color: "bg-amber-50 text-amber-600" },
  { title: "Pending Approvals", key: "pendingApprovals", icon: Clock, color: "bg-yellow-50 text-yellow-700" },
  { title: "Total Transactions", key: "transactionCount", icon: ArrowLeftRight, color: "bg-pink-50 text-pink-600" },
];

const TYPE_COLORS = {
  deposit: "#0d9488",
  withdrawal: "#f59e0b",
  transfer_debit: "#6366f1",
  transfer_credit: "#8b5cf6",
  reversal: "#ef4444",
  adjustment: "#64748b",
  savings: "#0d9488",
  current: "#6366f1",
  fixed_deposit: "#f59e0b",
};

const TYPE_LABELS = {
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  transfer_debit: "Transfer Debit",
  transfer_credit: "Transfer Credit",
  reversal: "Reversal",
  adjustment: "Adjustment",
  savings: "Savings",
  current: "Current",
  fixed_deposit: "Fixed Deposit",
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
};

const getPersonName = (value) => {
  if (!value) return "—";
  if (typeof value === "object") return value.fullName || value.name || "—";
  return String(value);
};

const EmptyState = ({ icon: Icon, title, description }) => (
  <div className="flex min-h-52 flex-col items-center justify-center px-5 py-8 text-center">
    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
      <Icon size={27} />
    </div>
    <h3 className="mt-4 font-semibold text-slate-700">{title}</h3>
    <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">{description}</p>
  </div>
);

const DashboardSection = ({ title, subtitle, icon: Icon, children }) => (
  <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
    <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
        <Icon size={21} />
      </div>
      <div>
        <h2 className="font-bold text-slate-800">{title}</h2>
        <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      </div>
    </div>
    {children}
  </section>
);

const AdminDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");
      const response = await api.get("/admin/dashboard");
      setDashboard(response.data?.data || null);
    } catch (err) {
      console.error("Dashboard Error:", err);
      setError(err.response?.data?.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const monthlyRows = useMemo(() => {
    return (dashboard?.monthlyTransactions || []).map((monthRow) => {
      const counts = {};
      (monthRow.items || []).forEach((item) => {
        counts[item.type] = (counts[item.type] || 0) + Number(item.count || 0);
      });
      return { month: monthRow.month, counts, total: Object.values(counts).reduce((sum, count) => sum + count, 0) };
    });
  }, [dashboard]);

  const accountTypes = dashboard?.accountTypeDistribution || [];
  const totalAccountsInDistribution = accountTypes.reduce((sum, item) => sum + Number(item.count || 0), 0);
  const donutBackground = useMemo(() => {
    if (!totalAccountsInDistribution) return "#e2e8f0";
    let current = 0;
    const stops = accountTypes.map((item) => {
      const start = current;
      current += (Number(item.count || 0) / totalAccountsInDistribution) * 100;
      return `${TYPE_COLORS[item.type] || "#94a3b8"} ${start}% ${current}%`;
    });
    return `conic-gradient(${stops.join(", ")})`;
  }, [accountTypes, totalAccountsInDistribution]);

  const recentTransactions = dashboard?.recentTransactions || [];
  const totals = dashboard?.totals || {};
  const chartTypes = ["deposit", "withdrawal", "transfer_debit", "transfer_credit"];

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-amber-600 border-t-transparent" />
          <p className="mt-4 text-sm text-slate-500">Loading banking statistics...</p>
        </div>
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <h2 className="font-semibold text-red-700">Dashboard Error</h2>
        <p className="mt-2 text-sm text-red-600">{error}</p>
        <button onClick={() => fetchDashboard()} className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white">Try Again</button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Dashboard Overview</h1>
          <p className="mt-2 text-sm text-slate-500">Welcome back! Here is your banking overview.</p>
        </div>
        <button onClick={() => fetchDashboard(true)} disabled={refreshing} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-60">
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error} Showing the last successfully loaded data.</div>}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {statistics.map((item) => {
          const Icon = item.icon;
          const value = totals[item.key] ?? 0;
          return (
            <div key={item.key} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-500">{item.title}</p>
                  <h2 className="mt-3 text-3xl font-bold text-slate-800">{Number(value).toLocaleString("en-IN")}</h2>
                </div>
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${item.color}`}><Icon size={23} /></div>
              </div>
              <p className="mt-4 text-xs text-slate-400">Current database total</p>
            </div>
          );
        })}
      </div>

      <DashboardSection title="Monthly Transaction Analytics" subtitle="Monthly transaction counts by transaction type" icon={ChartNoAxesCombined}>
        {monthlyRows.length === 0 ? (
          <EmptyState icon={CalendarDays} title="No monthly transaction data" description="Monthly analytics will appear here when transactions are recorded." />
        ) : (
          <div className="space-y-5 p-5">
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {chartTypes.map((type) => (
                <div key={type} className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: TYPE_COLORS[type] }} />
                  {TYPE_LABELS[type]}
                </div>
              ))}
            </div>
            <div className="space-y-5">
              {monthlyRows.map((row) => (
                <div key={row.month} className="grid grid-cols-1 gap-2 sm:grid-cols-[90px_minmax(0,1fr)_55px] sm:items-center">
                  <p className="text-sm font-semibold text-slate-600">{new Date(`${row.month}-01T00:00:00`).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</p>
                  <div className="flex h-8 min-w-0 overflow-hidden rounded-md bg-slate-100">
                    {chartTypes.map((type) => {
                      const count = row.counts[type] || 0;
                      const width = row.total ? (count / row.total) * 100 : 0;
                      return width > 0 ? <div key={type} title={`${TYPE_LABELS[type]}: ${count}`} style={{ width: `${width}%`, backgroundColor: TYPE_COLORS[type] }} /> : null;
                    })}
                  </div>
                  <p className="text-sm font-bold text-slate-700 sm:text-right">{row.total} total</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400">Bars represent transaction counts, not monetary amounts. Transfer debit and credit entries are shown separately.</p>
          </div>
        )}
      </DashboardSection>

      <DashboardSection title="Account Type Distribution" subtitle="Number of accounts in each account category" icon={PieChart}>
        {accountTypes.length === 0 || totalAccountsInDistribution === 0 ? (
          <EmptyState icon={Wallet} title="No account distribution data" description="Account type distribution will appear here after bank accounts are created." />
        ) : (
          <div className="grid grid-cols-1 items-center gap-8 p-6 md:grid-cols-2">
            <div className="flex justify-center">
              <div className="relative h-52 w-52 rounded-full" style={{ background: donutBackground }}>
                <div className="absolute inset-8 flex flex-col items-center justify-center rounded-full bg-white">
                  <span className="text-3xl font-bold text-slate-800">{totalAccountsInDistribution}</span>
                  <span className="text-xs text-slate-500">Total Accounts</span>
                </div>
              </div>
            </div>
            <div className="space-y-5">
              {accountTypes.map((item) => {
                const count = Number(item.count || 0);
                const percentage = totalAccountsInDistribution ? (count / totalAccountsInDistribution) * 100 : 0;
                return (
                  <div key={item.type}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: TYPE_COLORS[item.type] || "#94a3b8" }} />
                        <span className="text-sm font-medium text-slate-700">{TYPE_LABELS[item.type] || item.type}</span>
                      </div>
                      <span className="text-sm font-semibold text-slate-800">{count} ({percentage.toFixed(1)}%)</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${percentage}%`, backgroundColor: TYPE_COLORS[item.type] || "#94a3b8" }} /></div>
                    {item.balance?.formatted && <p className="mt-1 text-xs text-slate-400">Total balance: {item.balance.formatted}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </DashboardSection>

      <DashboardSection title="Recent Transactions" subtitle="Latest banking activities" icon={ReceiptText}>
        {recentTransactions.length === 0 ? (
          <EmptyState icon={ArrowLeftRight} title="No transactions available" description="Recent deposits, withdrawals and transfers will appear here when transactions are recorded." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Reference</th>
                  <th className="px-5 py-4 font-semibold">Type</th>
                  <th className="px-5 py-4 font-semibold">Customer</th>
                  <th className="px-5 py-4 font-semibold">Account</th>
                  <th className="px-5 py-4 font-semibold">Amount</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTransactions.map((transaction) => (
                  <tr key={transaction._id} className="transition hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-slate-800">{transaction.reference || "—"}</td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-700">
                      <span className="inline-flex items-center gap-2">
                        <span className="text-amber-600">{transaction.direction === "credit" ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}</span>
                        {TYPE_LABELS[transaction.type] || transaction.type || "—"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">{getPersonName(transaction.customer)}</td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">{transaction.account?.accountNumber || "—"}</td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-slate-800">{transaction.amountFormatted || "—"}</td>
                    <td className="px-5 py-4"><span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold capitalize ${transaction.status === "completed" ? "bg-green-50 text-green-700" : transaction.status === "reversed" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>{transaction.status || "Unknown"}</span></td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">{formatDate(transaction.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DashboardSection>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>Dashboard data is based on the latest successful API response.</span>
        <span>Last generated: {formatDate(dashboard?.generatedAt)}</span>
      </div>
    </div>
  );
};

export default AdminDashboard;
