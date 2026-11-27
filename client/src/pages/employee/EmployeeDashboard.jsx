
import { useCallback, useEffect, useState } from "react";
import {
  Users,
  Building2,
  Wallet,
  Clock,
  ArrowDownCircle,
  ArrowUpCircle,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Receipt,
} from "lucide-react";
import api from "../../services/api";

const formatNumber = (value = 0) => {
  return new Intl.NumberFormat("en-IN").format(value || 0);
};

const formatMoney = (value, currency = "INR") => {
  const amount = Number(value || 0) / 100;

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || "INR",
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
};

const StatCard = ({ title, value, icon: Icon, description }) => {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-2xl font-bold text-slate-800">
            {formatNumber(value)}
          </h3>
          <p className="mt-2 text-xs text-slate-400">{description}</p>
        </div>

        <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
};

const SummaryCard = ({ title, items = [], icon: Icon, type }) => {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-center justify-between">
        <h3 className="font-semibold text-slate-800">{title}</h3>
        <div
          className={`rounded-lg p-2 ${
            type === "deposit"
              ? "bg-green-50 text-green-600"
              : "bg-orange-50 text-orange-600"
          }`}
        >
          <Icon size={20} />
        </div>
      </div>

      {items.length === 0 ? (
        <p className="py-5 text-center text-sm text-slate-400">
          No data available
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item, index) => (
            <div
              key={`${item.currency || "currency"}-${index}`}
              className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0 last:pb-0"
            >
              <div>
                <p className="text-sm font-medium text-slate-700">
                  {item.currency || "INR"}
                </p>
                <p className="text-xs text-slate-400">
                  {formatNumber(item.count)} transactions
                </p>
              </div>

              <p className="text-sm font-semibold text-slate-800">
                {item.totalFormatted ||
                  formatMoney(item.total, item.currency)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const EmployeeDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/employees/me/dashboard");

      const data = response.data?.data;

      if (!data) {
        throw new Error("Invalid dashboard response from server.");
      }

      setDashboard(data);
    } catch (err) {
      console.error("Employee dashboard error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={35}
            className="mx-auto animate-spin text-amber-600"
          />
          <p className="mt-4 text-sm text-slate-500">
            Loading employee dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
        <AlertCircle size={40} className="mx-auto text-red-500" />

        <h2 className="mt-4 text-lg font-semibold text-slate-800">
          Unable to Load Dashboard
        </h2>

        <p className="mt-2 text-sm text-slate-500">{error}</p>

        <button
          onClick={loadDashboard}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-amber-700"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  const pendingTasks = dashboard?.pendingTasks || {};

  const hasRecentTransactions =
    Array.isArray(dashboard?.recentTransactions) &&
    dashboard.recentTransactions.length > 0;

  return (
    <div className="space-y-7">
      {/* Page Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Employee Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Overview of your branch activities and banking operations.
          </p>
        </div>

        <button
          onClick={loadDashboard}
          className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Statistics */}
      <section>
        <h2 className="mb-4 text-base font-semibold text-slate-800">
          Overview
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Assigned Customers"
            value={dashboard?.assignedCustomers}
            icon={Users}
            description="Customers assigned to you"
          />

          <StatCard
            title="Branch Customers"
            value={dashboard?.branchCustomers}
            icon={Building2}
            description="Total customers in your branch"
          />

          <StatCard
            title="Accounts Created"
            value={dashboard?.accountsCreated}
            icon={Wallet}
            description="Accounts opened by you"
          />

          <StatCard
            title="Pending Accounts"
            value={pendingTasks.pendingAccounts}
            icon={Clock}
            description="Accounts awaiting processing"
          />
        </div>
      </section>

      {/* Today's Transactions */}
      <section>
        <h2 className="mb-4 text-base font-semibold text-slate-800">
          Today's Transactions
        </h2>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SummaryCard
            title="Today's Deposits"
            items={dashboard?.todaysDeposits}
            icon={ArrowDownCircle}
            type="deposit"
          />

          <SummaryCard
            title="Today's Withdrawals"
            items={dashboard?.todaysWithdrawals}
            icon={ArrowUpCircle}
            type="withdrawal"
          />
        </div>
      </section>

      {/* Pending Tasks */}
      <section>
        <h2 className="mb-4 text-base font-semibold text-slate-800">
          Pending Tasks
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <p className="text-sm text-slate-500">
                Customers Without Accounts
              </p>
              <h3 className="mt-2 text-2xl font-bold text-slate-800">
                {formatNumber(pendingTasks.customersWithoutAccounts)}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Active customers without bank accounts
              </p>
            </div>

            <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
              <Users size={23} />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <p className="text-sm text-slate-500">
                Accounts Awaiting Approval
              </p>
              <h3 className="mt-2 text-2xl font-bold text-slate-800">
                {formatNumber(pendingTasks.pendingAccounts)}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Pending account applications
              </p>
            </div>

            <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
              <Clock size={23} />
            </div>
          </div>
        </div>
      </section>

      {/* Recent Transactions */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-800">
              Recent Transactions
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Latest transactions available to your account
            </p>
          </div>

          <Receipt size={21} className="text-slate-400" />
        </div>

        {!hasRecentTransactions ? (
          <div className="px-5 py-12 text-center">
            <CheckCircle size={35} className="mx-auto text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-600">
              No recent transactions available
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Transactions will appear here when available.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Reference</th>
                  <th className="px-5 py-4 font-semibold">Type</th>
                  <th className="px-5 py-4 font-semibold">Amount</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 font-semibold">Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {dashboard.recentTransactions.map((transaction, index) => {
                  const amount =
                    transaction.amountFormatted ||
                    formatMoney(
                      transaction.amount,
                      transaction.currency || "INR"
                    );

                  return (
                    <tr
                      key={transaction._id || transaction.reference || index}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 font-medium text-slate-700">
                        {transaction.reference || transaction._id || "—"}
                      </td>

                      <td className="px-5 py-4 capitalize text-slate-600">
                        {transaction.type || "—"}
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-800">
                        {amount}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium capitalize text-green-700">
                          {transaction.status || "—"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-slate-500">
                        {transaction.createdAt
                          ? new Date(
                              transaction.createdAt
                            ).toLocaleString("en-IN")
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default EmployeeDashboard;
