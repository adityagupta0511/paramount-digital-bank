
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Wallet,
  CreditCard,
  TrendingUp,
  TrendingDown,
  Bell,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  Receipt,
  Eye,
  CalendarDays,
} from "lucide-react";

import api from "../../services/api";

// Format amounts stored in minor units (paise).
const formatMoney = (value = 0, currency = "INR") => {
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

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatMonth = (value) => {
  if (!value) return "";

  const [year, month] = value.split("-");

  return new Date(Number(year), Number(month) - 1).toLocaleDateString(
    "en-IN",
    { month: "short", year: "2-digit" }
  );
};

const StatCard = ({ title, value, description, icon: Icon, color }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <h3 className="mt-3 break-words text-2xl font-bold text-slate-800">
          {value}
        </h3>
        <p className="mt-2 text-xs text-slate-400">{description}</p>
      </div>

      <div className={`shrink-0 rounded-xl p-3 ${color}`}>
        <Icon size={23} />
      </div>
    </div>
  </div>
);

const CustomerDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/customers/me/dashboard");
      const data = response.data?.data;

      if (!data) {
        throw new Error("Invalid dashboard response from server.");
      }

      setDashboard(data);
    } catch (err) {
      console.error("Customer dashboard error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load customer dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const accounts = Array.isArray(dashboard?.accounts)
    ? dashboard.accounts
    : [];

  const balances = Array.isArray(dashboard?.totalBalances)
    ? dashboard.totalBalances
    : [];

  const transactions = Array.isArray(dashboard?.recentTransactions)
    ? dashboard.recentTransactions
    : [];

  const monthly = Array.isArray(dashboard?.monthly)
    ? dashboard.monthly
    : [];

  const activeAccounts = accounts.filter(
    (account) => account.status === "active"
  ).length;

  const monthlyChart = useMemo(() => {
    const grouped = {};

    monthly.forEach((item) => {
      const key = item.month;

      if (!grouped[key]) {
        grouped[key] = {
          month: key,
          income: {},
          expense: {},
        };
      }

      const target =
        item.type === "income"
          ? grouped[key].income
          : grouped[key].expense;

      target[item.currency || "INR"] =
        (target[item.currency || "INR"] || 0) + Number(item.total || 0);
    });

    return Object.values(grouped).slice(-6);
  }, [monthly]);

  const currencyTotals = useMemo(() => {
    const currencies = new Set();

    monthly.forEach((item) => {
      currencies.add(item.currency || "INR");
    });

    balances.forEach((item) => {
      currencies.add(item.currency || "INR");
    });

    return Array.from(currencies);
  }, [monthly, balances]);

  const getMonthlyValue = (entry, type, currency) => {
    return Number(entry?.[type]?.[currency] || 0);
  };

  const getMaxMonthlyValue = (currency) => {
    return Math.max(
      1,
      ...monthlyChart.flatMap((item) => [
        getMonthlyValue(item, "income", currency),
        getMonthlyValue(item, "expense", currency),
      ])
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={35}
            className="mx-auto animate-spin text-amber-600"
          />
          <p className="mt-4 text-sm text-slate-500">
            Loading customer dashboard...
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
          type="button"
          onClick={loadDashboard}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-amber-700"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Customer Dashboard
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Welcome to your Paramount Bank digital banking account.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Overview */}
      <section>
        <h2 className="mb-4 text-base font-semibold text-slate-800">
          Account Overview
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Accounts"
            value={accounts.length}
            description="All your bank accounts"
            icon={Wallet}
            color="bg-amber-50 text-amber-600"
          />

          <StatCard
            title="Active Accounts"
            value={activeAccounts}
            description="Currently active accounts"
            icon={CheckCircle}
            color="bg-green-50 text-green-600"
          />

          <StatCard
            title="Total Balance"
            value={
              balances.length === 1
                ? formatMoney(balances[0].total, balances[0].currency)
                : `${balances.length} currencies`
            }
            description="Combined balance by currency"
            icon={CreditCard}
            color="bg-amber-50 text-amber-600"
          />

          <StatCard
            title="Unread Notifications"
            value={dashboard?.unreadNotifications || 0}
            description="Notifications awaiting review"
            icon={Bell}
            color="bg-orange-50 text-orange-600"
          />
        </div>
      </section>

      {/* Total Balances */}
      <section>
        <h2 className="mb-4 text-base font-semibold text-slate-800">
          Your Total Balances
        </h2>

        {balances.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <Wallet size={35} className="mx-auto text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">
              No account balance available.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {balances.map((item) => (
              <div
                key={item.currency}
                className="rounded-xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm"
              >
                <p className="text-sm font-medium text-slate-500">
                  {item.currency} Balance
                </p>

                <h3 className="mt-3 text-2xl font-bold text-slate-800">
                  {formatMoney(item.total, item.currency)}
                </h3>

                <p className="mt-2 text-xs text-slate-400">
                  Across your active and pending accounts
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* My Accounts */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-800">
              My Bank Accounts
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Overview of your registered accounts
            </p>
          </div>

          <Wallet size={21} className="text-slate-400" />
        </div>

        {accounts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <Wallet size={38} className="mx-auto text-slate-300" />

            <h3 className="mt-3 font-semibold text-slate-700">
              No Bank Accounts Found
            </h3>

            <p className="mt-1 text-sm text-slate-400">
              Your bank accounts will appear here when available.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {accounts.map((account) => {
              const currency =
                typeof account.currency === "object"
                  ? account.currency?.code || "INR"
                  : account.currency || "INR";

              const balance =
                account.balanceFormatted ||
                formatMoney(account.balance, currency);

              return (
                <div
                  key={account._id || account.accountNumber}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                >
                  <div className="flex items-start justify-between border-b border-slate-100 p-5">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                        <CreditCard size={22} />
                      </div>

                      <div>
                        <h3 className="font-semibold capitalize text-slate-800">
                          {String(account.type || "Bank").replaceAll(
                            "_",
                            " "
                          )}{" "}
                          Account
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                          A/C: {account.accountNumber || "—"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                        account.status === "active"
                          ? "bg-green-50 text-green-700"
                          : account.status === "pending"
                            ? "bg-orange-50 text-orange-700"
                            : account.status === "frozen"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {account.status || "Unknown"}
                    </span>
                  </div>

                  <div className="p-5">
                    <p className="text-sm text-slate-500">
                      Available Balance
                    </p>

                    <h3 className="mt-2 text-2xl font-bold text-slate-800">
                      {balance}
                    </h3>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                      <span>Currency: {currency}</span>

                      <span>
                        Opened:{" "}
                        {account.openedAt
                          ? new Date(account.openedAt).toLocaleDateString(
                              "en-IN"
                            )
                          : "—"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Monthly Analytics */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-800">
              Monthly Income & Expenses
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Your transaction activity over the last six months
            </p>
          </div>

          <CalendarDays size={21} className="text-slate-400" />
        </div>

        {monthlyChart.length === 0 ? (
          <div className="py-10 text-center">
            <TrendingUp size={35} className="mx-auto text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">
              No monthly transaction data available.
            </p>
          </div>
        ) : (
          <div className="space-y-7">
            {currencyTotals.map((currency) => {
              const maxValue = getMaxMonthlyValue(currency);

              return (
                <div key={currency}>
                  <p className="mb-4 text-sm font-semibold text-slate-700">
                    {currency}
                  </p>

                  <div className="space-y-5">
                    {monthlyChart.map((item) => {
                      const income = getMonthlyValue(
                        item,
                        "income",
                        currency
                      );

                      const expense = getMonthlyValue(
                        item,
                        "expense",
                        currency
                      );

                      if (!income && !expense) return null;

                      return (
                        <div key={`${item.month}-${currency}`}>
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-sm font-medium text-slate-600">
                              {formatMonth(item.month)}
                            </span>

                            <span className="text-xs text-slate-400">
                              Income: {formatMoney(income, currency)}
                              {" · "}
                              Expense: {formatMoney(expense, currency)}
                            </span>
                          </div>

                          <div className="space-y-2">
                            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-emerald-500"
                                style={{
                                  width: `${(income / maxValue) * 100}%`,
                                }}
                              />
                            </div>

                            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-orange-400"
                                style={{
                                  width: `${(expense / maxValue) * 100}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            <div className="flex flex-wrap gap-5 border-t border-slate-100 pt-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="h-3 w-3 rounded-full bg-emerald-500" />
                Income
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="h-3 w-3 rounded-full bg-orange-400" />
                Expense
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Recent Transactions */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-800">
              Recent Transactions
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Your latest five transactions
            </p>
          </div>

          <Receipt size={21} className="text-slate-400" />
        </div>

        {transactions.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <CheckCircle size={35} className="mx-auto text-slate-300" />

            <p className="mt-3 text-sm font-medium text-slate-600">
              No Recent Transactions
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Your transactions will appear here when available.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Reference</th>
                  <th className="px-5 py-4 font-semibold">Type</th>
                  <th className="px-5 py-4 font-semibold">Direction</th>
                  <th className="px-5 py-4 font-semibold">Amount</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 font-semibold">Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {transactions.map((transaction, index) => {
                  const currency =
                    typeof transaction.currency === "object"
                      ? transaction.currency?.code || "INR"
                      : transaction.currency || "INR";

                  const amount =
                    transaction.amountFormatted ||
                    formatMoney(transaction.amount, currency);

                  const isCredit = transaction.direction === "credit";

                  return (
                    <tr
                      key={
                        transaction._id ||
                        transaction.reference ||
                        index
                      }
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 font-medium text-slate-700">
                        {transaction.reference || "—"}
                      </td>

                      <td className="px-5 py-4 capitalize text-slate-600">
                        {transaction.type || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            isCredit ? "text-green-600" : "text-orange-600"
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownCircle size={15} />
                          ) : (
                            <ArrowUpCircle size={15} />
                          )}

                          {transaction.direction || "—"}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-semibold text-slate-800">
                        {amount}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                            transaction.status === "completed"
                              ? "bg-green-50 text-green-700"
                              : transaction.status === "pending"
                                ? "bg-orange-50 text-orange-700"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {transaction.status || "—"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {formatDate(transaction.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
          <p className="text-xs text-slate-400">
            Showing {transactions.length} recent transactions
          </p>

          <Receipt size={17} className="text-slate-400" />
        </div>
      </section>

      {/* Notifications */}
      {(dashboard?.unreadNotifications || 0) > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4">
          <Bell size={20} className="mt-0.5 shrink-0 text-orange-600" />

          <div>
            <p className="font-semibold text-orange-800">
              You have unread notifications
            </p>

            <p className="mt-1 text-sm text-orange-700">
              You have {dashboard.unreadNotifications} unread notification(s).
              Please check your notification inbox.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerDashboard;
