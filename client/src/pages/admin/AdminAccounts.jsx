import { useEffect, useState } from "react";
import {
  Wallet,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  AlertCircle,
  User,
  Building2,
  CalendarDays,
  CreditCard,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Clock3,
  FileText,
} from "lucide-react";

import api from "../../services/api";

const statusStyles = {
  active: "bg-green-50 text-green-700",
  pending: "bg-amber-50 text-amber-700",
  frozen: "bg-amber-50 text-amber-700",
  inactive: "bg-red-50 text-red-700",
};

const StatusBadge = ({ status }) => (
  <span
    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
      statusStyles[status] || "bg-slate-100 text-slate-600"
    }`}
  >
    {status || "Unknown"}
  </span>
);

const getAccountsFromResponse = (response) => {
  const result = response?.data?.data;

  if (Array.isArray(result)) {
    return {
      items: result,
      meta: response.data.meta || {},
    };
  }

  if (Array.isArray(result?.items)) {
    return {
      items: result.items,
      meta: result.meta || response.data.meta || {},
    };
  }

  if (Array.isArray(response?.data?.items)) {
    return {
      items: response.data.items,
      meta: response.data.meta || {},
    };
  }

  return { items: [], meta: {} };
};

const AdminAccounts = () => {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");

  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [selectedAccount, setSelectedAccount] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  // Account status management
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [targetStatus, setTargetStatus] = useState("");
  const [statusReason, setStatusReason] = useState("");
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusError, setStatusError] = useState("");

  // Account transaction history
  const [transactions, setTransactions] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionsError, setTransactionsError] = useState("");
  const [transactionPage, setTransactionPage] = useState(1);
  const [transactionMeta, setTransactionMeta] = useState({
    page: 1,
    limit: 5,
    total: 0,
    totalPages: 1,
  });

  // Transaction details
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [transactionDetailsLoading, setTransactionDetailsLoading] = useState(false);
  const [transactionDetailsError, setTransactionDetailsError] = useState("");

  const viewTransactionDetails = async (transaction) => {
    if (!transaction?._id) return;

    setSelectedTransaction(transaction);
    setTransactionDetailsLoading(true);
    setTransactionDetailsError("");

    try {
      const response = await api.get(`/transactions/${transaction._id}`);
      const result = response?.data?.data;
      setSelectedTransaction(result?.transaction || result || transaction);
    } catch (err) {
      console.error("Transaction Details Error:", err);
      setTransactionDetailsError(
        err.response?.data?.message || "Unable to load transaction details.",
      );
    } finally {
      setTransactionDetailsLoading(false);
    }
  };

  const fetchAccounts = async (filters = {}) => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/accounts", {
        params: {
          page: filters.page ?? page,
          limit: 10,
          search: (filters.search ?? search) || undefined,
          status: (filters.status ?? status) || undefined,
          type: (filters.type ?? type) || undefined,
        },
      });

      const result = getAccountsFromResponse(response);

      setAccounts(result.items);
      setMeta({
        page: result.meta.page || filters.page || page,
        limit: result.meta.limit || 10,
        total: result.meta.total ?? result.items.length,
        totalPages: result.meta.totalPages || 1,
      });
    } catch (err) {
      console.error("Admin Accounts Error:", err);
      setError(err.response?.data?.message || "Unable to load bank accounts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, [page, search, status, type]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleFilterChange = (setter) => (e) => {
    setPage(1);
    setter(e.target.value);
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setType("");
    setPage(1);
  };

  const viewAccount = async (account) => {
    try {
      setTransactionPage(1);
      setTransactions([]);
      setTransactionsError("");
      setSelectedAccount(account);
      fetchAccountTransactions(account._id, 1);
      setDetailsLoading(true);
      setDetailsError("");

      const response = await api.get(`/accounts/${account._id}`);
      const result = response.data?.data;

      setSelectedAccount(result?.account || result || account);
    } catch (err) {
      console.error("Account Details Error:", err);
      setDetailsError(
        err.response?.data?.message || "Unable to load account details.",
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const fetchAccountTransactions = async (accountId, requestedPage = 1) => {
    if (!accountId) return;

    try {
      setTransactionsLoading(true);
      setTransactionsError("");

      const response = await api.get("/transactions", {
        params: {
          account: accountId,
          page: requestedPage,
          limit: 5,
          sortBy: "createdAt",
          sortOrder: "desc",
        },
      });

      const result = response?.data?.data;
      const items = Array.isArray(result?.items)
        ? result.items
        : Array.isArray(result)
          ? result
          : [];

      const pagination = result?.meta || response?.data?.meta || {};

      setTransactions(items);
      setTransactionMeta({
        page: pagination.page || requestedPage,
        limit: pagination.limit || 5,
        total: pagination.total ?? items.length,
        totalPages: pagination.totalPages || 1,
      });
    } catch (err) {
      console.error("Account Transactions Error:", err);
      setTransactions([]);
      setTransactionsError(
        err.response?.data?.message ||
          "Unable to load transaction history."
      );
    } finally {
      setTransactionsLoading(false);
    }
  };

  const formatTransactionAmount = (transaction) => {
    if (transaction.amountFormatted) return transaction.amountFormatted;

    const currency = transaction.currency;
    const symbol = currency?.symbol || "₹";
    const decimals = currency?.decimals ?? 2;
    const amount = (transaction.amount || 0) / Math.pow(10, decimals);

    return `${symbol}${amount.toLocaleString("en-IN", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`;
  };

  const formatTransactionDate = (date) => {
    if (!date) return "—";
    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getTransactionDirection = (transaction) => {
    if (transaction.direction) return transaction.direction;
    if (["deposit", "transfer_in", "credit"].includes(transaction.type)) {
      return "credit";
    }
    return "debit";
  };

  const openStatusModal = (nextStatus) => {
    setTargetStatus(nextStatus);
    setStatusReason("");
    setStatusError("");
    setShowStatusModal(true);
  };

  const closeStatusModal = () => {
    if (statusSaving) return;
    setShowStatusModal(false);
    setTargetStatus("");
    setStatusReason("");
    setStatusError("");
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();

    if (!selectedAccount?._id || !targetStatus) return;

    if (targetStatus !== "active" && statusReason.trim().length < 3) {
      setStatusError("Please enter a reason of at least 3 characters.");
      return;
    }

    try {
      setStatusSaving(true);
      setStatusError("");

      const updateResponse = await api.patch(
        `/accounts/${selectedAccount._id}/status`,
        {
          status: targetStatus,
          ...(targetStatus !== "active" ? { reason: statusReason.trim() } : {}),
        }
      );

      const updatedData = updateResponse.data?.data;
      const updatedAccount = updatedData?.account || updatedData;
      if (updatedAccount) setSelectedAccount(updatedAccount);

      setShowStatusModal(false);
      setTargetStatus("");
      setStatusReason("");
      await fetchAccounts();
    } catch (err) {
      console.error("Account Status Update Error:", err);
      setStatusError(
        err.response?.data?.message || "Unable to update account status."
      );
    } finally {
      setStatusSaving(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getBalance = (account) => {
    const currency = account?.currency;
    const symbol = currency?.symbol || "₹";
    const decimals = currency?.decimals ?? 2;

    const balanceInMinorUnits = account?.balance ?? 0;
    const balance = balanceInMinorUnits / Math.pow(10, decimals);

    return `${symbol}${balance.toLocaleString("en-IN", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`;
  };

  const getCustomerName = (account) =>
    account?.customer?.fullName ||
    account?.customer?.name ||
    "Unknown Customer";

  const getAccountType = (account) =>
    account?.type || account?.accountType || "—";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Account Management
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            View and monitor bank accounts across all branches.
          </p>
        </div>

        <button
          onClick={() => fetchAccounts()}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Account Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Accounts</p>
              <h2 className="mt-2 text-2xl font-bold text-slate-800">
                {meta.total.toLocaleString("en-IN")}
              </h2>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Wallet size={24} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Active Accounts</p>
              <h2 className="mt-2 text-2xl font-bold text-green-600">
                {accounts.filter((a) => a.status === "active").length}
              </h2>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-600">
              <CreditCard size={24} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Pending Accounts</p>
              <h2 className="mt-2 text-2xl font-bold text-amber-600">
                {accounts.filter((a) => a.status === "pending").length}
              </h2>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <CalendarDays size={24} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Frozen Accounts</p>
              <h2 className="mt-2 text-2xl font-bold text-amber-600">
                {accounts.filter((a) => a.status === "frozen").length}
              </h2>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Wallet size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row">
          <form onSubmit={handleSearch} className="flex flex-1 gap-2">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search account number or customer..."
                className="w-full rounded-lg border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
              />
            </div>

            <button
              type="submit"
              className="rounded-lg bg-amber-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-amber-700"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap gap-3">
            <select
              value={status}
              onChange={handleFilterChange(setStatus)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 outline-none focus:border-amber-500"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="frozen">Frozen</option>
              <option value="inactive">Inactive</option>
            </select>

            <select
              value={type}
              onChange={handleFilterChange(setType)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 outline-none focus:border-amber-500"
            >
              <option value="">All Account Types</option>
              <option value="savings">Savings</option>
              <option value="current">Current</option>
              <option value="fixed_deposit">Fixed Deposit</option>
            </select>

            <button
              onClick={resetFilters}
              className="rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Accounts Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-bold text-slate-800">All Bank Accounts</h2>
            <p className="mt-1 text-xs text-slate-500">
              Showing {accounts.length} of {meta.total} accounts
            </p>
          </div>

          <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
            Page {meta.page} of {meta.totalPages}
          </span>
        </div>

        {error ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <AlertCircle size={35} className="text-red-500" />
            <h3 className="mt-3 font-semibold text-slate-800">
              Unable to load accounts
            </h3>
            <p className="mt-2 text-sm text-red-600">{error}</p>
            <button
              onClick={() => fetchAccounts()}
              className="mt-4 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Try Again
            </button>
          </div>
        ) : loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-amber-600 border-t-transparent" />
            <p className="mt-4 text-sm text-slate-500">
              Loading bank accounts...
            </p>
          </div>
        ) : accounts.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
            <Wallet size={42} className="text-slate-300" />
            <h3 className="mt-4 font-semibold text-slate-700">
              No accounts found
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              No bank accounts match your search or selected filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-4 font-semibold">Account Number</th>
                  <th className="px-5 py-4 font-semibold">Customer</th>
                  <th className="px-5 py-4 font-semibold">Account Type</th>
                  <th className="px-5 py-4 font-semibold">Branch</th>
                  <th className="px-5 py-4 font-semibold">Balance</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 text-center font-semibold">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {accounts.map((account) => (
                  <tr
                    key={account._id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {account.accountNumber || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {getCustomerName(account)}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {account.customer?.customerNumber || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm capitalize text-slate-600">
                      {getAccountType(account).replaceAll("_", " ")}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {account.branch?.name || "—"}
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                      {getBalance(account)}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={account.status} />
                    </td>

                    <td className="px-5 py-4 text-center">
                      <button
                        type="button"
                        title="View account"
                        onClick={() => viewAccount(account)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-amber-600 transition hover:bg-amber-50"
                      >
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && accounts.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 px-5 py-4">
            <p className="text-sm text-slate-500">
              Page {meta.page} of {meta.totalPages} ({meta.total} total records)
            </p>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((prev) => prev - 1)}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                disabled={page >= meta.totalPages}
                onClick={() => setPage((prev) => prev + 1)}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Account Details Modal */}
      {selectedAccount && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-6"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedAccount(null);
          }}
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  Account Details
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  View complete account information.
                </p>
              </div>

              <button
                onClick={() => setSelectedAccount(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={22} />
              </button>
            </div>

            <div className="max-h-[75vh] space-y-5 overflow-y-auto p-6">
              {detailsLoading ? (
                <div className="flex min-h-48 items-center justify-center">
                  <div className="h-9 w-9 animate-spin rounded-full border-4 border-amber-600 border-t-transparent" />
                </div>
              ) : (
                <>
                  {detailsError && (
                    <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                      {detailsError}
                    </p>
                  )}

                  <div className="rounded-xl bg-amber-50 p-5">
                    <p className="text-sm text-amber-700">Account Number</p>
                    <h3 className="mt-1 text-2xl font-bold text-slate-800">
                      {selectedAccount.accountNumber || "—"}
                    </h3>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <StatusBadge status={selectedAccount.status} />
                      <span className="text-sm font-semibold text-slate-700">
                        {getBalance(selectedAccount)}
                      </span>
                    </div>
                  </div>

                  <section className="rounded-xl border border-slate-200 p-5">
                    <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
                      <CreditCard size={18} className="text-amber-600" />
                      Account Information
                    </h3>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-slate-500">Account Type</p>
                        <p className="mt-1 font-medium capitalize text-slate-800">
                          {getAccountType(selectedAccount).replaceAll("_", " ")}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Currency</p>
                        <p className="mt-1 font-medium text-slate-800">
                          {selectedAccount.currency?.code || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Created Date</p>
                        <p className="mt-1 font-medium text-slate-800">
                          {formatDate(selectedAccount.createdAt)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Updated Date</p>
                        <p className="mt-1 font-medium text-slate-800">
                          {formatDate(selectedAccount.updatedAt)}
                        </p>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-200 p-5">
                    <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
                      <User size={18} className="text-amber-600" />
                      Customer Information
                    </h3>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-slate-500">Customer Name</p>
                        <p className="mt-1 font-medium text-slate-800">
                          {getCustomerName(selectedAccount)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Customer ID</p>
                        <p className="mt-1 font-medium text-slate-800">
                          {selectedAccount.customer?.customerNumber || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Email</p>
                        <p className="mt-1 break-all font-medium text-slate-800">
                          {selectedAccount.customer?.email || "—"}
                        </p>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-200 p-5">
                    <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
                      <Building2 size={18} className="text-amber-600" />
                      Branch Information
                    </h3>

                    <p className="font-medium text-slate-800">
                      {selectedAccount.branch?.name || "—"}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {selectedAccount.branch?.code || ""}
                    </p>
                  </section>

                  {/* Account Transaction History */}
                  <section className="rounded-xl border border-slate-200 p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="flex items-center gap-2 font-semibold text-slate-800">
                          <ArrowLeftRight size={18} className="text-amber-600" />
                          Transaction History
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Transactions recorded for this bank account.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          fetchAccountTransactions(
                            selectedAccount._id,
                            transactionPage
                          )
                        }
                        disabled={transactionsLoading}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                      >
                        <RefreshCw
                          size={14}
                          className={transactionsLoading ? "animate-spin" : ""}
                        />
                        Refresh
                      </button>
                    </div>

                    {transactionsError && (
                      <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                        <p>{transactionsError}</p>
                        <button
                          type="button"
                          onClick={() =>
                            fetchAccountTransactions(
                              selectedAccount._id,
                              transactionPage
                            )
                          }
                          className="mt-2 font-semibold underline"
                        >
                          Try again
                        </button>
                      </div>
                    )}

                    {transactionsLoading ? (
                      <div className="flex min-h-28 items-center justify-center">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-600 border-t-transparent" />
                      </div>
                    ) : !transactionsError && transactions.length === 0 ? (
                      <div className="flex min-h-28 flex-col items-center justify-center rounded-lg bg-slate-50 px-4 text-center">
                        <FileText size={28} className="text-slate-300" />
                        <p className="mt-2 text-sm font-medium text-slate-600">
                          No transactions found
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Transactions for this account will appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {transactions.map((transaction) => {
                          const direction = getTransactionDirection(transaction);
                          const isCredit = direction === "credit";

                          return (
                            <div
                              key={transaction._id}
                              className="flex flex-col gap-3 rounded-lg border border-slate-100 p-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="flex min-w-0 items-start gap-3">
                                <div
                                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                                    isCredit
                                      ? "bg-green-50 text-green-600"
                                      : "bg-red-50 text-red-600"
                                  }`}
                                >
                                  {isCredit ? (
                                    <ArrowDownLeft size={19} />
                                  ) : (
                                    <ArrowUpRight size={19} />
                                  )}
                                </div>

                                <div className="min-w-0">
                                  <p className="font-semibold capitalize text-slate-800">
                                    {(transaction.type || "Transaction").replaceAll("_", " ")}
                                  </p>
                                  <p className="mt-1 break-all text-xs text-slate-500">
                                    Ref: {transaction.reference || "—"}
                                  </p>
                                  {transaction.description && (
                                    <p className="mt-1 text-xs text-slate-500">
                                      {transaction.description}
                                    </p>
                                  )}
                                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                                    <Clock3 size={12} />
                                    {formatTransactionDate(transaction.createdAt)}
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                                <p
                                  className={`font-bold ${
                                    isCredit ? "text-green-600" : "text-red-600"
                                  }`}
                                >
                                  {isCredit ? "+" : "-"}
                                  {formatTransactionAmount(transaction)}
                                </p>
                                <span
                                  className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                                    transaction.status === "completed" ||
                                    transaction.status === "success"
                                      ? "bg-green-50 text-green-700"
                                      : transaction.status === "pending"
                                        ? "bg-amber-50 text-amber-700"
                                        : transaction.status === "failed" ||
                                            transaction.status === "reversed"
                                          ? "bg-red-50 text-red-700"
                                          : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  {transaction.status || "Unknown"}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => viewTransactionDetails(transaction)}
                                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-amber-700 transition hover:bg-amber-50"
                                >
                                  <Eye size={13} />
                                  View details
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {!transactionsLoading &&
                      !transactionsError &&
                      transactionMeta.total > 0 && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                          <p className="text-xs text-slate-500">
                            Showing {transactions.length} of {transactionMeta.total} transactions
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={transactionPage <= 1}
                              onClick={() => {
                                const nextPage = transactionPage - 1;
                                setTransactionPage(nextPage);
                                fetchAccountTransactions(selectedAccount._id, nextPage);
                              }}
                              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 disabled:opacity-40"
                            >
                              Previous
                            </button>
                            <span className="text-xs text-slate-500">
                              {transactionMeta.page} / {transactionMeta.totalPages}
                            </span>
                            <button
                              type="button"
                              disabled={transactionPage >= transactionMeta.totalPages}
                              onClick={() => {
                                const nextPage = transactionPage + 1;
                                setTransactionPage(nextPage);
                                fetchAccountTransactions(selectedAccount._id, nextPage);
                              }}
                              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 disabled:opacity-40"
                            >
                              Next
                            </button>
                          </div>
                        </div>
                      )}
                  </section>

                  {/* Account Status Management */}
                  <section className="rounded-xl border border-slate-200 p-5">
                    <h3 className="mb-3 font-semibold text-slate-800">
                      Account Status Management
                    </h3>

                    <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      Current status:
                      <StatusBadge status={selectedAccount.status} />
                    </div>

                    {selectedAccount.statusReason && (
                      <p className="mb-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                        <span className="font-semibold">Previous status reason: </span>
                        {selectedAccount.statusReason}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-3">
                      {selectedAccount.status === "active" && (
                        <>
                          <button
                            type="button"
                            onClick={() => openStatusModal("frozen")}
                            className="rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700"
                          >
                            Freeze Account
                          </button>
                          <button
                            type="button"
                            onClick={() => openStatusModal("inactive")}
                            disabled={Number(selectedAccount.balance || 0) > 0}
                            title={
                              Number(selectedAccount.balance || 0) > 0
                                ? "Withdraw or move the balance before deactivating this account"
                                : "Deactivate account"
                            }
                            className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Deactivate Account
                          </button>
                        </>
                      )}

                      {selectedAccount.status === "frozen" && (
                        <>
                          <button
                            type="button"
                            onClick={() => openStatusModal("active")}
                            className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
                          >
                            Activate Account
                          </button>
                          <button
                            type="button"
                            onClick={() => openStatusModal("inactive")}
                            disabled={Number(selectedAccount.balance || 0) > 0}
                            title={
                              Number(selectedAccount.balance || 0) > 0
                                ? "Withdraw or move the balance before deactivating this account"
                                : "Deactivate account"
                            }
                            className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Deactivate Account
                          </button>
                        </>
                      )}

                      {selectedAccount.status === "inactive" && (
                        <button
                          type="button"
                          onClick={() => openStatusModal("active")}
                          className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
                        >
                          Activate Account
                        </button>
                      )}

                      {selectedAccount.status === "pending" && (
                        <p className="text-sm text-amber-700">
                          This account is pending and cannot be changed from this screen.
                        </p>
                      )}
                    </div>

                    {Number(selectedAccount.balance || 0) > 0 &&
                      selectedAccount.status !== "inactive" && (
                        <p className="mt-3 text-xs text-amber-700">
                          Deactivation is available only after the account balance reaches zero.
                        </p>
                      )}
                  </section>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Transaction Details Modal */}
      {selectedTransaction && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !transactionDetailsLoading) {
              setSelectedTransaction(null);
              setTransactionDetailsError("");
            }
          }}
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  Transaction Details
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Complete information for this transaction.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedTransaction(null);
                  setTransactionDetailsError("");
                }}
                disabled={transactionDetailsLoading}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
                aria-label="Close transaction details"
              >
                <X size={22} />
              </button>
            </div>

            <div className="max-h-[75vh] space-y-5 overflow-y-auto p-6">
              {transactionDetailsLoading ? (
                <div className="flex min-h-48 items-center justify-center">
                  <div className="h-9 w-9 animate-spin rounded-full border-4 border-amber-600 border-t-transparent" />
                </div>
              ) : transactionDetailsError ? (
                <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                  <p>{transactionDetailsError}</p>
                  <button
                    type="button"
                    onClick={() => viewTransactionDetails(selectedTransaction)}
                    className="mt-3 font-semibold underline"
                  >
                    Try again
                  </button>
                </div>
              ) : (
                <>
                  <div className="rounded-xl bg-amber-50 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-sm text-amber-700">Transaction Amount</p>
                        <p className="mt-1 text-2xl font-bold text-slate-800">
                          {formatTransactionAmount(selectedTransaction)}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                          ["completed", "success"].includes(selectedTransaction.status)
                            ? "bg-green-100 text-green-700"
                            : selectedTransaction.status === "pending"
                              ? "bg-amber-100 text-amber-700"
                              : ["failed", "reversed"].includes(selectedTransaction.status)
                                ? "bg-red-100 text-red-700"
                                : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {selectedTransaction.status || "Unknown"}
                      </span>
                    </div>
                    <p className="mt-3 break-all text-xs text-slate-500">
                      Reference: {selectedTransaction.reference || "—"}
                    </p>
                  </div>

                  <section className="rounded-xl border border-slate-200 p-5">
                    <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
                      <FileText size={18} className="text-amber-600" />
                      Transaction Information
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-slate-500">Transaction Type</p>
                        <p className="mt-1 font-medium capitalize text-slate-800">
                          {(selectedTransaction.type || "—").replaceAll("_", " ")}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Direction</p>
                        <p className="mt-1 font-medium capitalize text-slate-800">
                          {getTransactionDirection(selectedTransaction)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Transaction Date</p>
                        <p className="mt-1 font-medium text-slate-800">
                          {formatTransactionDate(selectedTransaction.createdAt)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Currency</p>
                        <p className="mt-1 font-medium text-slate-800">
                          {selectedTransaction.currency?.code || "—"}
                        </p>
                      </div>
                      <div className="sm:col-span-2">
                        <p className="text-xs text-slate-500">Description</p>
                        <p className="mt-1 break-words font-medium text-slate-800">
                          {selectedTransaction.description || "No description provided"}
                        </p>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-200 p-5">
                    <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
                      <CreditCard size={18} className="text-amber-600" />
                      Account Information
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-slate-500">Account Number</p>
                        <p className="mt-1 font-medium text-slate-800">
                          {selectedTransaction.account?.accountNumber ||
                            selectedAccount?.accountNumber ||
                            "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Account Type</p>
                        <p className="mt-1 font-medium capitalize text-slate-800">
                          {(selectedTransaction.account?.type || selectedAccount?.type || "—").replaceAll("_", " ")}
                        </p>
                      </div>
                      {selectedTransaction.counterAccount && (
                        <div className="sm:col-span-2">
                          <p className="text-xs text-slate-500">Counter Account</p>
                          <p className="mt-1 font-medium text-slate-800">
                            {selectedTransaction.counterAccount.accountNumber || "—"}
                          </p>
                        </div>
                      )}
                      <div>
                        <p className="text-xs text-slate-500">Balance After Transaction</p>
                        <p className="mt-1 font-medium text-slate-800">
                          {selectedTransaction.balanceAfterFormatted ||
                            (selectedTransaction.balanceAfter != null
                              ? formatTransactionAmount({
                                  ...selectedTransaction,
                                  amount: selectedTransaction.balanceAfter,
                                  amountFormatted: undefined,
                                })
                              : "—")}
                        </p>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-200 p-5">
                    <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
                      <User size={18} className="text-amber-600" />
                      Processing Information
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-slate-500">Processed By</p>
                        <p className="mt-1 font-medium text-slate-800">
                          {selectedTransaction.performedBy?.fullName || "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Processor Role</p>
                        <p className="mt-1 font-medium capitalize text-slate-800">
                          {selectedTransaction.performedBy?.role || "—"}
                        </p>
                      </div>
                      {selectedTransaction.performedBy?.employeeCode && (
                        <div>
                          <p className="text-xs text-slate-500">Employee Code</p>
                          <p className="mt-1 font-medium text-slate-800">
                            {selectedTransaction.performedBy.employeeCode}
                          </p>
                        </div>
                      )}
                    </div>
                  </section>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Status Change Confirmation Modal */}
      {showStatusModal && selectedAccount && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeStatusModal();
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  Confirm Status Change
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Change account <span className="font-semibold text-slate-700">{selectedAccount.accountNumber}</span> to{" "}
                  <span className="font-semibold capitalize text-slate-800">{targetStatus}</span>?
                </p>
              </div>
              <button
                type="button"
                onClick={closeStatusModal}
                disabled={statusSaving}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
                aria-label="Close confirmation"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleStatusUpdate} className="mt-5 space-y-4">
              {targetStatus !== "active" && (
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Reason for status change <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={statusReason}
                    onChange={(e) => setStatusReason(e.target.value)}
                    placeholder="Enter the reason..."
                    rows={3}
                    minLength={3}
                    maxLength={200}
                    required
                    className="w-full rounded-lg border border-slate-200 p-3 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    Minimum 3 and maximum 200 characters.
                  </p>
                </div>
              )}

              {statusError && (
                <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {statusError}
                </p>
              )}

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={closeStatusModal}
                  disabled={statusSaving}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={statusSaving || (targetStatus !== "active" && statusReason.trim().length < 3)}
                  className="rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {statusSaving ? "Updating..." : "Confirm Change"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAccounts;
