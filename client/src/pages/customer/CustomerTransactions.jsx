
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  RefreshCw,
  Search,
  CalendarDays,
  ArrowLeftRight,
  Receipt,
  AlertCircle,
  Filter,
  X,
} from "lucide-react";

import api from "../../services/api";
import { ReceiptButton } from "../../components/common/StatementCard";

const formatMoney = (amount, currency = "INR") => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(Number(amount || 0) / 100);
};

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getStatusStyle = (status) => {
  switch (status?.toLowerCase()) {
    case "completed":
      return "bg-green-50 text-green-700";

    case "pending":
    case "processing":
      return "bg-yellow-50 text-yellow-700";

    case "failed":
    case "rejected":
      return "bg-red-50 text-red-700";

    case "reversed":
      return "bg-purple-50 text-purple-700";

    default:
      return "bg-gray-100 text-gray-600";
  }
};

const CustomerTransactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [directionFilter, setDirectionFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const fetchTransactions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/customers/me/transactions");

      const result = response.data?.data;

      const transactionList = Array.isArray(result)
        ? result
        : result?.items || result?.transactions || [];

      setTransactions(transactionList);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load transactions. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        transaction.reference?.toLowerCase().includes(searchText) ||
        transaction.type?.toLowerCase().includes(searchText) ||
        transaction.description?.toLowerCase().includes(searchText);

      const matchesType =
        typeFilter === "all" ||
        transaction.type?.toLowerCase() === typeFilter;

      const matchesStatus =
        statusFilter === "all" ||
        transaction.status?.toLowerCase() === statusFilter;

      const matchesDirection =
        directionFilter === "all" ||
        transaction.direction?.toLowerCase() === directionFilter;

      const transactionDate = transaction.createdAt
        ? new Date(transaction.createdAt)
        : null;

      const matchesFromDate =
        !fromDate ||
        (transactionDate &&
          transactionDate >= new Date(`${fromDate}T00:00:00`));

      const matchesToDate =
        !toDate ||
        (transactionDate &&
          transactionDate <= new Date(`${toDate}T23:59:59.999`));

      return (
        matchesSearch &&
        matchesType &&
        matchesStatus &&
        matchesDirection &&
        matchesFromDate &&
        matchesToDate
      );
    });
  }, [
    transactions,
    search,
    typeFilter,
    statusFilter,
    directionFilter,
    fromDate,
    toDate,
  ]);

  const totalCredits = filteredTransactions
    .filter((item) => item.direction?.toLowerCase() === "credit")
    .reduce((total, item) => total + Number(item.amount || 0), 0);

  const totalDebits = filteredTransactions
    .filter((item) => item.direction?.toLowerCase() === "debit")
    .reduce((total, item) => total + Number(item.amount || 0), 0);

  const clearFilters = () => {
    setSearch("");
    setTypeFilter("all");
    setStatusFilter("all");
    setDirectionFilter("all");
    setFromDate("");
    setToDate("");
  };

  const hasFilters =
    search ||
    typeFilter !== "all" ||
    statusFilter !== "all" ||
    directionFilter !== "all" ||
    fromDate ||
    toDate;

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={32}
            className="mx-auto mb-3 animate-spin text-amber-600"
          />
          <p className="text-gray-500">
            Loading your transactions...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Transactions
          </h1>
          <p className="mt-1 text-gray-500">
            View and track all your banking transactions.
          </p>
        </div>

        <button
          onClick={fetchTransactions}
          className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:bg-gray-50"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          <AlertCircle size={20} />
          <p>{error}</p>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Total Transactions
            </p>
            <div className="rounded-lg bg-amber-50 p-3 text-amber-600">
              <Receipt size={23} />
            </div>
          </div>
          <h2 className="mt-4 text-3xl font-bold text-slate-800">
            {filteredTransactions.length}
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            Transactions matching your filters
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Total Credits
            </p>
            <div className="rounded-lg bg-green-50 p-3 text-green-600">
              <ArrowDownCircle size={23} />
            </div>
          </div>
          <h2 className="mt-4 text-2xl font-bold text-green-600">
            {formatMoney(totalCredits)}
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            Incoming transactions
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Total Debits
            </p>
            <div className="rounded-lg bg-orange-50 p-3 text-orange-600">
              <ArrowUpCircle size={23} />
            </div>
          </div>
          <h2 className="mt-4 text-2xl font-bold text-orange-600">
            {formatMoney(totalDebits)}
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            Outgoing transactions
          </p>
        </div>
      </div>

      {/* Filters */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter size={19} className="text-amber-600" />
            <h2 className="font-semibold text-slate-800">
              Search & Filters
            </h2>
          </div>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1 text-sm font-medium text-red-600 hover:text-red-700"
            >
              <X size={16} />
              Clear Filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {/* Search */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-600">
              Search Transaction
            </label>

            <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-3">
              <Search size={18} className="text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Reference, type..."
                className="w-full py-2.5 text-sm outline-none"
              />
            </div>
          </div>

          {/* Transaction Type */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-600">
              Transaction Type
            </label>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500"
            >
              <option value="all">All Types</option>
              <option value="deposit">Deposit</option>
              <option value="withdrawal">Withdrawal</option>
              <option value="transfer">Transfer</option>
            </select>
          </div>

          {/* Direction */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-600">
              Transaction Direction
            </label>

            <select
              value={directionFilter}
              onChange={(e) => setDirectionFilter(e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500"
            >
              <option value="all">All Directions</option>
              <option value="credit">Credit</option>
              <option value="debit">Debit</option>
            </select>
          </div>

          {/* Status */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-600">
              Transaction Status
            </label>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="failed">Failed</option>
              <option value="rejected">Rejected</option>
              <option value="reversed">Reversed</option>
            </select>
          </div>

          {/* From Date */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-600">
              From Date
            </label>

            <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-3">
              <CalendarDays size={17} className="text-gray-400" />
              <input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full py-2.5 text-sm outline-none"
              />
            </div>
          </div>

          {/* To Date */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-600">
              To Date
            </label>

            <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-3">
              <CalendarDays size={17} className="text-gray-400" />
              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full py-2.5 text-sm outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Transactions Table */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-5">
          <div>
            <h2 className="font-semibold text-slate-800">
              Transaction History
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Your available transaction records
            </p>
          </div>

          <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-700">
            {filteredTransactions.length} Records
          </span>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-12 text-center">
            <ArrowLeftRight
              size={42}
              className="mx-auto mb-4 text-gray-400"
            />
            <h3 className="font-semibold text-slate-700">
              No Transactions Found
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Try changing your search or filter criteria.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Reference</th>
                  <th className="px-5 py-4 font-semibold">Type</th>
                  <th className="px-5 py-4 font-semibold">Direction</th>
                  <th className="px-5 py-4 font-semibold">Amount</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 font-semibold">Date</th>
                  <th className="px-5 py-4 font-semibold">Receipt</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredTransactions.map((transaction) => {
                  const isCredit =
                    transaction.direction?.toLowerCase() === "credit";

                  const currency =
                    typeof transaction.currency === "object"
                      ? transaction.currency?.code || "INR"
                      : transaction.currency || "INR";

                  return (
                    <tr
                      key={
                        transaction._id ||
                        transaction.id ||
                        transaction.reference
                      }
                      className="transition hover:bg-gray-50"
                    >
                      <td className="whitespace-nowrap px-5 py-4">
                        <span className="font-medium text-slate-800">
                          {transaction.reference || "N/A"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 capitalize text-gray-600">
                        {transaction.type || "N/A"}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={`flex items-center gap-2 text-sm font-medium ${
                            isCredit ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownCircle size={17} />
                          ) : (
                            <ArrowUpCircle size={17} />
                          )}

                          {transaction.direction || "N/A"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-800">
                        {transaction.amountFormatted ||
                          formatMoney(transaction.amount, currency)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${getStatusStyle(
                            transaction.status
                          )}`}
                        >
                          {transaction.status || "Unknown"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-500">
                        {formatDate(transaction.createdAt)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {transaction._id && <ReceiptButton transactionId={transaction._id} />}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-gray-100 px-5 py-4 text-sm text-gray-500">
          Showing {filteredTransactions.length} of {transactions.length} loaded transactions
        </div>
      </section>
    </div>
  );
};

export default CustomerTransactions;
