
import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  ReceiptText,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  AlertCircle,
  CalendarDays,
  User,
  Wallet,
  Hash,
  Download,
} from "lucide-react";
import api from "../../services/api";

const PAGE_LIMIT = 10;

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getValue = (value) => {
  if (!value) return "—";

  if (typeof value === "object") {
    return (
      value.fullName ||
      value.name ||
      value.accountNumber ||
      value.customerNumber ||
      "—"
    );
  }

  return String(value);
};

const getTypeLabel = (type) => {
  const labels = {
    deposit: "Deposit",
    withdrawal: "Withdrawal",
    transfer_debit: "Transfer Debit",
    transfer_credit: "Transfer Credit",
    reversal: "Reversal",
    adjustment: "Adjustment",
  };

  return labels[type] || type || "—";
};

const getStatusClass = (status) => {
  switch (status) {
    case "completed":
      return "bg-green-50 text-green-700";

    case "reversed":
      return "bg-red-50 text-red-700";

    default:
      return "bg-amber-50 text-amber-700";
  }
};

const formatAmount = (transaction) => {
  if (transaction.amountFormatted) {
    return transaction.amountFormatted;
  }

  const currency = transaction.currency;
  const symbol =
    typeof currency === "object" ? currency?.symbol || "₹" : "₹";

  const decimals =
    typeof currency === "object" ? currency?.decimals ?? 2 : 2;

  const amount = Number(transaction.amount || 0) / Math.pow(10, decimals);

  return `${symbol}${amount.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
};

const getDirectionLabel = (direction) => {
  if (direction === "credit") return "Credit";
  if (direction === "debit") return "Debit";
  return "—";
};

const EmployeeTransactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [dateError, setDateError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    type: "",
    direction: "",
    status: "",
    from: "",
    to: "",
  });

  const [page, setPage] = useState(1);

  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const fetchTransactions = useCallback(async () => {
    if (filters.from && filters.to && filters.from > filters.to) {
      setDateError("From Date cannot be later than To Date.");
      setTransactions([]);
      setMeta({
        page: 1,
        limit: PAGE_LIMIT,
        total: 0,
        totalPages: 1,
      });
      setLoading(false);
      setRefreshing(false);
      return;
    }

    setDateError("");

    try {
      setLoading(true);
      setError("");

      const params = {
        page,
        limit: PAGE_LIMIT,
        sortBy: "createdAt",
        order: "desc",
      };

      if (filters.search) params.search = filters.search;
      if (filters.type) params.type = filters.type;
      if (filters.direction) params.direction = filters.direction;
      if (filters.status) params.status = filters.status;
      if (filters.from) params.from = filters.from;
      if (filters.to) params.to = filters.to;

      const response = await api.get("/transactions", { params });

      const responseData = response.data?.data;

      let items = [];
      let pagination = response.data?.meta;

      if (Array.isArray(responseData)) {
        items = responseData;
      } else if (Array.isArray(responseData?.items)) {
        items = responseData.items;
        pagination = responseData.meta || pagination;
      }

      setTransactions(items);

      setMeta({
        page: pagination?.page || page,
        limit: pagination?.limit || PAGE_LIMIT,
        total: pagination?.total ?? items.length,
        totalPages: pagination?.totalPages || 1,
      });
    } catch (err) {
      console.error("Failed to fetch transactions:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load transactions. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const handleSearch = (e) => {
    e.preventDefault();

    setPage(1);
    setFilters((prev) => ({
      ...prev,
      search: searchInput.trim(),
    }));
  };

  const handleFilterChange = (name, value) => {
    setPage(1);

    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleDateChange = (name, value) => {
    const nextFilters = {
      ...filters,
      [name]: value,
    };

    if (
      nextFilters.from &&
      nextFilters.to &&
      nextFilters.from > nextFilters.to
    ) {
      setDateError("From Date cannot be later than To Date.");
    } else {
      setDateError("");
    }

    setPage(1);
    setFilters(nextFilters);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchTransactions();
  };

  // Export the transactions currently loaded on this page.
  const handleExportCSV = () => {
    if (transactions.length === 0) return;

    const headers = [
      "Transaction Reference",
      "Transaction Type",
      "Account Number",
      "Customer Name",
      "Amount",
      "Direction",
      "Status",
      "Transaction Date",
      "Description",
    ];

    const escapeCSV = (value) => {
      const text = String(value ?? "");
      return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = transactions.map((transaction) => [
      transaction.reference,
      getTypeLabel(transaction.type),
      getValue(transaction.account),
      getValue(transaction.customer),
      formatAmount(transaction),
      getDirectionLabel(transaction.direction),
      transaction.status,
      formatDate(transaction.createdAt),
      transaction.description,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    // BOM helps spreadsheet applications display UTF-8 text and ₹ correctly.
    const blob = new Blob(["\uFEFF", csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Paramount-Bank-Transactions-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const handleViewDetails = async (transaction) => {
    setSelectedTransaction(transaction);
    setDetailsLoading(true);
    setDetailsError("");

    try {
      const response = await api.get(`/transactions/${transaction._id}`);

      const data = response.data?.data;

      setSelectedTransaction(
        data?.transaction || data || transaction
      );
    } catch (err) {
      console.error("Failed to fetch transaction details:", err);

      setDetailsError(
        err.response?.data?.message ||
          "Unable to load transaction details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeDetails = () => {
    setSelectedTransaction(null);
    setDetailsError("");
  };

  const getTransactionIcon = (type) => {
    if (type === "deposit" || type === "transfer_credit") {
      return <ArrowDownLeft size={17} />;
    }

    if (type === "withdrawal" || type === "transfer_debit") {
      return <ArrowUpRight size={17} />;
    }

    return <ArrowLeftRight size={17} />;
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View and manage transactions of your assigned customers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExportCSV}
            disabled={loading || transactions.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={17} />
            Export CSV
          </button>

          <button
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={refreshing || loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* Summary Card */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total Transactions
              </p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">
                {meta.total}
              </h2>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <ReceiptText size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Current Page
              </p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">
                {meta.page} / {meta.totalPages}
              </h2>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <CalendarDays size={23} />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-slate-800">
          Search & Filters
        </h2>

        <form
          onSubmit={handleSearch}
          className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
          <div className="relative min-w-0">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search transaction reference..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
            />
          </div>

          <select
            value={filters.type}
            onChange={(e) => handleFilterChange("type", e.target.value)}
            className="min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
          >
            <option value="">All Types</option>
            <option value="deposit">Deposit</option>
            <option value="withdrawal">Withdrawal</option>
            <option value="transfer_debit">Transfer Debit</option>
            <option value="transfer_credit">Transfer Credit</option>
            <option value="reversal">Reversal</option>
            <option value="adjustment">Adjustment</option>
          </select>

          <select
            value={filters.direction}
            onChange={(e) =>
              handleFilterChange("direction", e.target.value)
            }
            className="min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
          >
            <option value="">All Directions</option>
            <option value="credit">Credit</option>
            <option value="debit">Debit</option>
          </select>

          <select
            value={filters.status}
            onChange={(e) => handleFilterChange("status", e.target.value)}
            className="min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
          >
            <option value="">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="reversed">Reversed</option>
          </select>

          <div className="min-w-0">
            <label
              htmlFor="transaction-from-date"
              className="mb-1.5 block text-xs font-medium text-slate-600"
            >
              From Date
            </label>
            <input
              id="transaction-from-date"
              type="date"
              value={filters.from}
              max={filters.to || undefined}
              onChange={(e) => handleDateChange("from", e.target.value)}
              className="w-full min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
            />
          </div>

          <div className="min-w-0">
            <label
              htmlFor="transaction-to-date"
              className="mb-1.5 block text-xs font-medium text-slate-600"
            >
              To Date
            </label>
            <input
              id="transaction-to-date"
              type="date"
              value={filters.to}
              min={filters.from || undefined}
              onChange={(e) => handleDateChange("to", e.target.value)}
              className="w-full min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
            />
          </div>

          <button
            type="submit"
            className="rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700"
          >
            Search
          </button>

          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              setPage(1);
              setFilters({
                search: "",
                type: "",
                direction: "",
                status: "",
                from: "",
                to: "",
              });
              setDateError("");
            }}
            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Clear
          </button>
        </form>

        {dateError && (
          <p className="mt-3 text-sm font-medium text-red-600" role="alert">
            {dateError}
          </p>
        )}
      </div>

      {/* Transactions Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-800">
              Transaction History
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {meta.total} transaction(s) found
            </p>
          </div>

          <ReceiptText size={21} className="text-slate-400" />
        </div>

        {error ? (
          <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
            <AlertCircle size={35} className="text-red-500" />
            <p className="mt-3 text-sm font-medium text-red-600">{error}</p>

            <button
              onClick={handleRefresh}
              className="mt-4 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
            >
              Try Again
            </button>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-500">
            <RefreshCw size={20} className="animate-spin text-amber-600" />
            Loading transactions...
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <ReceiptText size={42} className="text-slate-300" />
            <h3 className="mt-3 font-semibold text-slate-700">
              No Transactions Found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              No transactions match your current search or filters.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Reference</th>
                    <th className="px-5 py-4 font-semibold">Type</th>
                    <th className="px-5 py-4 font-semibold">Account</th>
                    <th className="px-5 py-4 font-semibold">Amount</th>
                    <th className="px-5 py-4 font-semibold">Direction</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Date</th>
                    <th className="px-5 py-4 text-right font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {transactions.map((transaction) => (
                    <tr
                      key={transaction._id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <p className="whitespace-nowrap text-sm font-semibold text-slate-800">
                          {transaction.reference || "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 whitespace-nowrap text-sm text-slate-700">
                          <span className="text-amber-600">
                            {getTransactionIcon(transaction.type)}
                          </span>
                          {getTypeLabel(transaction.type)}
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {getValue(transaction.account)}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-sm font-semibold text-slate-900">
                        {formatAmount(transaction)}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {getDirectionLabel(transaction.direction)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusClass(
                            transaction.status
                          )}`}
                        >
                          {transaction.status || "Unknown"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">
                        {formatDate(transaction.createdAt)}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => handleViewDetails(transaction)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-100 px-3 py-2 text-xs font-semibold text-amber-700 transition hover:bg-amber-50"
                        >
                          <Eye size={15} />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
              <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-700">
                  {(meta.page - 1) * meta.limit + 1}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-slate-700">
                  {Math.min(meta.page * meta.limit, meta.total)}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-700">
                  {meta.total}
                </span>{" "}
                transactions
              </p>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  disabled={meta.page <= 1 || loading}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>

                <span className="px-2 text-sm font-semibold text-slate-700">
                  {meta.page} / {meta.totalPages}
                </span>

                <button
                  onClick={() =>
                    setPage((prev) =>
                      Math.min(meta.totalPages, prev + 1)
                    )
                  }
                  disabled={meta.page >= meta.totalPages || loading}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Transaction Details Modal */}
      {selectedTransaction && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          onClick={closeDetails}
        >
          <div
            className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Transaction Details
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedTransaction.reference || "Transaction"}
                </p>
              </div>

              <button
                onClick={closeDetails}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close transaction details"
              >
                <X size={20} />
              </button>
            </div>

            {detailsLoading ? (
              <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-500">
                <RefreshCw size={20} className="animate-spin text-amber-600" />
                Loading transaction details...
              </div>
            ) : (
              <div className="space-y-5 p-6">
                {detailsError && (
                  <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                    {detailsError}
                  </div>
                )}

                {/* Amount */}
                <div className="rounded-xl bg-amber-50 p-5 text-center">
                  <p className="text-sm text-amber-700">Transaction Amount</p>
                  <h3 className="mt-2 text-3xl font-bold text-amber-800">
                    {formatAmount(selectedTransaction)}
                  </h3>

                  <span
                    className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusClass(
                      selectedTransaction.status
                    )}`}
                  >
                    {selectedTransaction.status || "Unknown"}
                  </span>
                </div>

                {/* Details */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <DetailItem
                    icon={<Hash size={17} />}
                    label="Transaction Reference"
                    value={selectedTransaction.reference}
                  />

                  <DetailItem
                    icon={<ReceiptText size={17} />}
                    label="Transaction Type"
                    value={getTypeLabel(selectedTransaction.type)}
                  />

                  <DetailItem
                    icon={<Wallet size={17} />}
                    label="Account Number"
                    value={getValue(selectedTransaction.account)}
                  />

                  <DetailItem
                    icon={<User size={17} />}
                    label="Customer"
                    value={getValue(selectedTransaction.customer)}
                  />

                  <DetailItem
                    icon={<ArrowLeftRight size={17} />}
                    label="Direction"
                    value={getDirectionLabel(selectedTransaction.direction)}
                  />

                  <DetailItem
                    icon={<CalendarDays size={17} />}
                    label="Transaction Date"
                    value={formatDate(selectedTransaction.createdAt)}
                  />

                  <DetailItem
                    icon={<Wallet size={17} />}
                    label="Balance After"
                    value={
                      selectedTransaction.balanceAfterFormatted ||
                      (selectedTransaction.balanceAfter != null
                        ? formatAmount({
                            ...selectedTransaction,
                            amount: selectedTransaction.balanceAfter,
                            amountFormatted: null,
                          })
                        : "—")
                    }
                  />

                  <DetailItem
                    icon={<User size={17} />}
                    label="Processed By"
                    value={getValue(selectedTransaction.performedBy)}
                  />
                </div>

                {selectedTransaction.description && (
                  <div className="rounded-lg bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Description
                    </p>
                    <p className="mt-2 text-sm text-slate-700">
                      {selectedTransaction.description}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end border-t border-slate-100 px-6 py-4">
              <button
                onClick={closeDetails}
                className="rounded-lg bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const DetailItem = ({ icon, label, value }) => (
  <div className="min-w-0">
    <div className="flex items-center gap-2 text-slate-400">
      {icon}
      <p className="text-xs font-medium">{label}</p>
    </div>

    <p className="mt-1 break-words text-sm font-semibold text-slate-800">
      {getValue(value)}
    </p>
  </div>
);

export default EmployeeTransactions;
