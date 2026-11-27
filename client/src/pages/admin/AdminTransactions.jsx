import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  Filter,
  RefreshCw,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  FileText,
  Wallet,
  UserRound,
  AlertCircle,
} from "lucide-react";
import api from "../../services/api";

const TRANSACTION_TYPES = [
  { value: "deposit", label: "Deposit" },
  { value: "withdrawal", label: "Withdrawal" },
  { value: "transfer_debit", label: "Transfer (Debit)" },
  { value: "transfer_credit", label: "Transfer (Credit)" },
  { value: "reversal", label: "Reversal" },
  { value: "adjustment", label: "Adjustment" },
];

const TRANSACTION_STATUSES = [
  { value: "completed", label: "Completed" },
  { value: "reversed", label: "Reversed" },
];

const getPayload = (response) => response?.data?.data ?? response?.data ?? {};

const formatAmount = (transaction) => {
  if (transaction?.amountFormatted) return transaction.amountFormatted;
  const currency = transaction?.currency;
  const decimals = Number.isInteger(currency?.decimals) ? currency.decimals : 2;
  const amount = Number(transaction?.amount ?? 0) / 10 ** decimals;
  return `${currency?.symbol || currency?.code || "₹"}${amount.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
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

const humanize = (value) =>
  String(value || "—")
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const StatusPill = ({ status }) => {
  const styles = {
    completed: "bg-green-50 text-green-700",
    reversed: "bg-amber-50 text-amber-700",
  };
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status] || "bg-slate-100 text-slate-600"}`}>
      {humanize(status)}
    </span>
  );
};

const DirectionPill = ({ direction }) => {
  const credit = direction === "credit";
  return (
    <span className={`inline-flex items-center gap-1 text-sm font-semibold ${credit ? "text-green-700" : "text-red-600"}`}>
      {credit ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}
      {humanize(direction)}
    </span>
  );
};

const AdminTransactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({ search: "", type: "", status: "", direction: "" });
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [meta, setMeta] = useState({ total: 0, pages: 1, page: 1 });
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const fetchTransactions = useCallback(async (overrides = {}) => {
    setLoading(true);
    setError("");
    try {
      const nextPage = overrides.page ?? page;
      const nextFilters = overrides.filters ?? filters;
      const params = { page: nextPage, limit };
      Object.entries(nextFilters).forEach(([key, value]) => {
        if (value !== "" && value !== null && value !== undefined) params[key] = value;
      });

      const response = await api.get("/transactions", { params });

      // API list response: { success, message, data: [transactions], meta: {...} }
      const responseBody = response?.data ?? {};
      const payload = responseBody.data;

      const items = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.items)
          ? payload.items
          : Array.isArray(payload?.transactions)
            ? payload.transactions
            : [];

      setTransactions(items);

      // Pagination metadata is a sibling of `data` in this API response.
      const responseMeta = responseBody.meta ?? payload?.meta ?? {};
      setMeta({
        total: Number(responseMeta.total ?? responseMeta.totalItems ?? items.length),
        pages: Number(responseMeta.totalPages ?? responseMeta.pages ?? 1),
        page: Number(responseMeta.page ?? nextPage),
      });
    } catch (err) {
      console.error("Failed to load transactions:", err);
      setError(err.response?.data?.message || "Unable to load transactions. Please try again.");
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  }, [filters, limit, page]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const applySearch = (event) => {
    event.preventDefault();
    const nextFilters = { ...filters, search: searchInput.trim() };
    setFilters(nextFilters);
    setPage(1);
  };

  const updateFilter = (key, value) => {
    const nextFilters = { ...filters, [key]: value };
    setFilters(nextFilters);
    setPage(1);
  };

  const clearFilters = () => {
    const emptyFilters = { search: "", type: "", status: "", direction: "" };
    setSearchInput("");
    setFilters(emptyFilters);
    setPage(1);
  };

  const openTransactionDetails = async (transaction) => {
    setSelectedTransaction(transaction);
    setDetailLoading(true);
    setDetailError("");
    try {
      const response = await api.get(`/transactions/${transaction._id}`);
      setSelectedTransaction(getPayload(response));
    } catch (err) {
      console.error("Failed to load transaction details:", err);
      setDetailError(err.response?.data?.message || "Unable to load complete transaction details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetails = () => {
    setSelectedTransaction(null);
    setDetailError("");
  };

  const totalPages = Math.max(1, meta.pages || 1);
  const summary = useMemo(() => ({
    total: meta.total,
    completed: transactions.filter((item) => item.status === "completed").length,
    reversed: transactions.filter((item) => item.status === "reversed").length,
  }), [meta.total, transactions]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Transaction Management</h1>
          <p className="mt-1 text-sm text-slate-500">Monitor and review transactions across all branches.</p>
        </div>
        <button
          onClick={() => fetchTransactions()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Total Transactions</p>
            <Activity className="text-amber-600" size={22} />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-800">{summary.total}</p>
          <p className="mt-1 text-xs text-slate-400">All matching records</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Completed on this page</p>
            <Wallet className="text-green-600" size={22} />
          </div>
          <p className="mt-2 text-3xl font-bold text-green-600">{summary.completed}</p>
          <p className="mt-1 text-xs text-slate-400">Current page only</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Reversed on this page</p>
            <AlertCircle className="text-amber-600" size={22} />
          </div>
          <p className="mt-2 text-3xl font-bold text-amber-600">{summary.reversed}</p>
          <p className="mt-1 text-xs text-slate-400">Current page only</p>
        </div>
      </div>

      <form onSubmit={applySearch} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(96px,auto)_minmax(80px,auto)]">
          <div className="relative min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search reference, account or description..."
              className="w-full min-w-0 rounded-lg border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
            />
          </div>
          <select value={filters.type} onChange={(event) => updateFilter("type", event.target.value)} className="w-full min-w-0 rounded-lg border border-slate-200 px-3 py-3 text-sm text-slate-700 outline-none focus:border-amber-500">
            <option value="">All Transaction Types</option>
            {TRANSACTION_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
          <select value={filters.direction} onChange={(event) => updateFilter("direction", event.target.value)} className="w-full min-w-0 rounded-lg border border-slate-200 px-3 py-3 text-sm text-slate-700 outline-none focus:border-amber-500">
            <option value="">All Directions</option>
            <option value="credit">Credit</option>
            <option value="debit">Debit</option>
          </select>
          <select value={filters.status} onChange={(event) => updateFilter("status", event.target.value)} className="w-full min-w-0 rounded-lg border border-slate-200 px-3 py-3 text-sm text-slate-700 outline-none focus:border-amber-500">
            <option value="">All Statuses</option>
            {TRANSACTION_STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
          </select>
          <button type="submit" className="inline-flex w-full min-w-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-amber-600 px-4 py-3 text-sm font-semibold text-white hover:bg-amber-700">
            <Search size={16} /> Search
          </button>
          <button type="button" onClick={clearFilters} className="w-full min-w-0 whitespace-nowrap rounded-lg border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            Clear
          </button>
        </div>
        <p className="mt-3 flex items-center gap-2 text-xs text-slate-400"><Filter size={14} /> Search supports transaction reference, description and account number.</p>
      </form>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-800">All Transactions</h2>
            <p className="mt-1 text-sm text-slate-500">Showing {transactions.length} of {meta.total} transactions</p>
          </div>
          <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">Page {page} of {totalPages}</span>
        </div>

        {error && (
          <div className="m-5 rounded-lg border border-red-100 bg-red-50 p-4 text-sm text-red-700">
            {error}
            <button onClick={() => fetchTransactions()} className="ml-2 font-semibold underline">Try again</button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Reference</th>
                <th className="px-5 py-4 font-semibold">Date & Time</th>
                <th className="px-5 py-4 font-semibold">Type</th>
                <th className="px-5 py-4 font-semibold">Account</th>
                <th className="px-5 py-4 font-semibold">Direction</th>
                <th className="px-5 py-4 font-semibold">Amount</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="8" className="px-5 py-16 text-center text-sm text-slate-500">Loading transactions...</td></tr>
              ) : transactions.length === 0 ? (
                <tr><td colSpan="8" className="px-5 py-16 text-center">
                  <FileText className="mx-auto mb-3 text-slate-300" size={36} />
                  <p className="font-semibold text-slate-700">No transactions found</p>
                  <p className="mt-1 text-sm text-slate-500">Try changing your search or filters.</p>
                </td></tr>
              ) : transactions.map((transaction) => (
                <tr key={transaction._id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-800">{transaction.reference || "—"}</p>
                    <p className="mt-1 max-w-[190px] truncate text-xs text-slate-400">{transaction.description || "No description"}</p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">{formatDate(transaction.createdAt)}</td>
                  <td className="px-5 py-4 text-sm font-medium text-slate-700">{humanize(transaction.type)}</td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-700">{transaction.account?.accountNumber || "—"}</p>
                    <p className="mt-1 text-xs capitalize text-slate-400">{humanize(transaction.account?.type)}</p>
                  </td>
                  <td className="px-5 py-4"><DirectionPill direction={transaction.direction} /></td>
                  <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-800">{formatAmount(transaction)}</td>
                  <td className="px-5 py-4"><StatusPill status={transaction.status} /></td>
                  <td className="px-5 py-4 text-right">
                    <button onClick={() => openTransactionDetails(transaction)} className="inline-flex items-center gap-2 rounded-lg border border-amber-100 px-3 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-50">
                      <Eye size={16} /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">Page {page} of {totalPages} ({meta.total} total records)</p>
          <div className="flex items-center gap-2">
            <button disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
              <ChevronLeft size={16} /> Previous
            </button>
            <button disabled={page >= totalPages || loading} onClick={() => setPage((current) => current + 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {selectedTransaction && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDetails(); }}>
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-800">Transaction Details</h2>
                <p className="mt-1 text-sm text-slate-500">Complete information for this transaction.</p>
              </div>
              <button onClick={closeDetails} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={22} /></button>
            </div>
            <div className="overflow-y-auto p-6">
              {detailLoading ? (
                <p className="py-12 text-center text-sm text-slate-500">Loading transaction details...</p>
              ) : detailError ? (
                <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
                  {detailError}
                  <button onClick={() => openTransactionDetails(selectedTransaction)} className="ml-2 font-semibold underline">Try again</button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-xl bg-amber-50 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-amber-700">Transaction Amount</p>
                        <p className="mt-1 text-3xl font-bold text-slate-800">{formatAmount(selectedTransaction)}</p>
                        <p className="mt-2 break-all text-xs text-slate-500">Reference: {selectedTransaction.reference || "—"}</p>
                      </div>
                      <StatusPill status={selectedTransaction.status} />
                    </div>
                  </div>

                  <section className="rounded-xl border border-slate-200 p-5">
                    <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800"><FileText size={19} className="text-amber-600" /> Transaction Information</h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Detail label="Transaction Type" value={humanize(selectedTransaction.type)} />
                      <Detail label="Direction" value={humanize(selectedTransaction.direction)} />
                      <Detail label="Transaction Date" value={formatDate(selectedTransaction.createdAt)} />
                      <Detail label="Currency" value={selectedTransaction.currency?.code || "—"} />
                      <Detail label="Description" value={selectedTransaction.description || "—"} wide />
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-200 p-5">
                    <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800"><Wallet size={19} className="text-amber-600" /> Account Information</h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Detail label="Account Number" value={selectedTransaction.account?.accountNumber || "—"} />
                      <Detail label="Account Type" value={humanize(selectedTransaction.account?.type)} />
                      <Detail label="Counter Account" value={selectedTransaction.counterAccount?.accountNumber || "—"} />
                      <Detail label="Balance After Transaction" value={selectedTransaction.balanceAfterFormatted || formatAmount({ amount: selectedTransaction.balanceAfter, currency: selectedTransaction.currency })} />
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-200 p-5">
                    <h3 className="mb-4 flex items-center gap-2 font-semibold text-slate-800"><UserRound size={19} className="text-amber-600" /> Processing Information</h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Detail label="Processed By" value={selectedTransaction.performedBy?.fullName || "—"} />
                      <Detail label="Processor Role" value={humanize(selectedTransaction.performedBy?.role || selectedTransaction.performedByRole)} />
                      <Detail label="Employee Code" value={selectedTransaction.performedBy?.employeeCode || "—"} />
                      <Detail label="Created At" value={formatDate(selectedTransaction.createdAt)} />
                    </div>
                  </section>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Detail = ({ label, value, wide }) => (
  <div className={wide ? "sm:col-span-2" : ""}>
    <p className="text-xs font-medium text-slate-500">{label}</p>
    <p className="mt-1 break-words text-sm font-semibold text-slate-800">{value || "—"}</p>
  </div>
);

export default AdminTransactions;
