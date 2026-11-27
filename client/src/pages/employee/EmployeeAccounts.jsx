
import { useCallback, useEffect, useState, useRef } from "react";
import {
  Wallet,
  Plus,
  Search,
  RefreshCw,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  AlertCircle,
  CheckCircle,
  Clock,
  User,
  CreditCard,
} from "lucide-react";
import api from "../../services/api";

const ACCOUNT_TYPES = [
  { value: "savings", label: "Savings Account" },
  { value: "current", label: "Current Account" },
  { value: "fixed_deposit", label: "Fixed Deposit Account" },
];

const STATUS_OPTIONS = [
  { value: "", label: "All Status" },
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "frozen", label: "Frozen" },
  { value: "inactive", label: "Inactive" },
];

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.response?.data?.error ||
  "Something went wrong. Please try again.";

const getAccountList = (response) => {
  const result = response.data?.data;

  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.items)) return result.items;
  if (Array.isArray(result?.accounts)) return result.accounts;

  return [];
};

const getMeta = (response) => {
  const result = response.data?.data;

  return (
    result?.meta ||
    response.data?.meta || {
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 1,
    }
  );
};

const getCustomerList = (response) => {
  const result = response.data?.data;

  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.items)) return result.items;

  return [];
};

const formatMoney = (amount, currency) => {
  const decimals = Number(currency?.decimals ?? 2);
  const value = Number(amount ?? 0) / Math.pow(10, decimals);

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency?.code || "INR",
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  } catch {
    return `${currency?.symbol || "₹"}${value.toFixed(decimals)}`;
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

const getStatusStyle = (status) => {
  const styles = {
    active: "bg-green-50 text-green-700",
    pending: "bg-amber-50 text-amber-700",
    frozen: "bg-amber-50 text-amber-700",
    inactive: "bg-red-50 text-red-700",
  };

  return styles[status] || "bg-slate-100 text-slate-600";
};

const StatCard = ({ icon: Icon, label, value, color }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
    <div className="flex items-center gap-4">
      <div className={`rounded-xl p-3 ${color}`}>
        <Icon size={25} />
      </div>

      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <h3 className="mt-1 text-2xl font-bold text-slate-900">
          {value}
        </h3>
      </div>
    </div>
  </div>
);

export default function EmployeeAccounts() {
  const [accounts, setAccounts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");

  const [loading, setLoading] = useState(true);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const createLockRef = useRef(false); // instant guard: opening an account with a balance must never run twice

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);

  const [form, setForm] = useState({
    customer: "",
    type: "savings",
    openingBalance: "0",
  });

  const [formError, setFormError] = useState("");

  const fetchAccounts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/accounts", {
        params: {
          page,
          limit: 10,
          search: search || undefined,
          status: status || undefined,
          type: type || undefined,
        },
      });

      setAccounts(getAccountList(response));
      setMeta(getMeta(response));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, status, type]);

  const fetchCustomers = useCallback(async () => {
    try {
      setCustomerLoading(true);

      const response = await api.get("/customers", {
        params: {
          page: 1,
          limit: 100,
          assignedToMe: true,
          status: "active",
        },
      });

      setCustomers(getCustomerList(response));
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setCustomerLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const refreshData = () => {
    fetchAccounts();
    fetchCustomers();
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    setFormError("");
    setSuccess("");

    if (!form.customer) {
      setFormError("Please select a customer.");
      return;
    }

    if (!form.type) {
      setFormError("Please select an account type.");
      return;
    }

    const openingBalance = Number(form.openingBalance);

    if (!Number.isFinite(openingBalance) || openingBalance < 0) {
      setFormError("Enter a valid opening balance.");
      return;
    }

    if (createLockRef.current) return;
    createLockRef.current = true;

    try {
      setSubmitting(true);

      const response = await api.post("/accounts", {
        customer: form.customer,
        type: form.type,
        openingBalance,
      });

      const queued =
        response.status === 202 ||
        response.data?.data?.queued === true ||
        response.data?.queued === true;

      setShowCreateModal(false);
      setForm({
        customer: "",
        type: "savings",
        openingBalance: "0",
      });

      setSuccess(
        queued
          ? "Account opening request sent for admin approval."
          : "Bank account created successfully!"
      );

      setPage(1);
      setSearch("");
      setSearchInput("");
      setStatus("");
      setType("");

      await fetchCustomers();

      if (!queued) {
        await fetchAccounts();
      } else {
        setLoading(false);
      }
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      createLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleViewAccount = async (accountId) => {
    try {
      setError("");

      const response = await api.get(`/accounts/${accountId}`);
      const result = response.data?.data;

      setSelectedAccount(result?.account || result);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const totalAccounts = Number(meta.total ?? accounts.length);
  const activeAccounts = accounts.filter(
    (account) => account.status === "active"
  ).length;

  const pendingAccounts = accounts.filter(
    (account) => account.status === "pending"
  ).length;

  return (
    <div className="space-y-6 p-6 md:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
            Account Management
          </h1>

          <p className="mt-2 text-slate-500">
            Manage bank accounts of your assigned customers.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={refreshData}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={18} />
            Refresh
          </button>

          <button
            onClick={() => {
              setFormError("");
              setShowCreateModal(true);
              fetchCustomers();
            }}
            className="flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-3 font-semibold text-white shadow-sm hover:bg-amber-700"
          >
            <Plus size={19} />
            Open New Account
          </button>
        </div>
      </div>

      {/* Alerts */}
      {success && (
        <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 px-5 py-3 text-green-700">
          <span>{success}</span>
          <button onClick={() => setSuccess("")}>
            <X size={19} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-5 py-3 text-red-700">
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <X size={19} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <StatCard
          icon={Wallet}
          label="Total Accounts"
          value={totalAccounts}
          color="bg-amber-50 text-amber-600"
        />

        <StatCard
          icon={CheckCircle}
          label="Active Accounts (Current Page)"
          value={activeAccounts}
          color="bg-green-50 text-green-600"
        />

        <StatCard
          icon={Clock}
          label="Pending Accounts (Current Page)"
          value={pendingAccounts}
          color="bg-amber-50 text-amber-600"
        />
      </div>

      {/* Search and filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <form
          onSubmit={handleSearch}
          className="flex flex-col gap-3 lg:flex-row"
        >
          <div className="relative flex-1">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              size={20}
            />

            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search account number or customer..."
              className="w-full rounded-lg border border-slate-200 py-3 pl-12 pr-4 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
            />
          </div>

          <button
            type="submit"
            className="rounded-lg bg-amber-600 px-7 py-3 font-semibold text-white hover:bg-amber-700"
          >
            Search
          </button>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-slate-700 outline-none focus:border-amber-500"
          >
            {STATUS_OPTIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-slate-700 outline-none focus:border-amber-500"
          >
            <option value="">All Account Types</option>
            {ACCOUNT_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </form>
      </div>

      {/* Accounts table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              My Customers' Accounts
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Showing {accounts.length} of {totalAccounts} accounts
            </p>
          </div>

          <span className="rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-700">
            Page {page} of {meta.totalPages || 1}
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <LoaderCircle className="animate-spin text-amber-600" size={34} />
          </div>
        ) : accounts.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
            <Wallet size={48} className="mb-4 text-slate-300" />

            <h3 className="text-lg font-semibold text-slate-800">
              No accounts found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              No bank accounts match your search or filters.
            </p>

            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-5 flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-3 font-semibold text-white hover:bg-amber-700"
            >
              <Plus size={18} />
              Open New Account
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Account Number</th>
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Account Type</th>
                    <th className="px-5 py-4">Balance</th>
                    <th className="px-5 py-4">Branch</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Opened Date</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {accounts.map((account) => (
                    <tr
                      key={account._id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-5 font-semibold text-slate-800">
                        {account.accountNumber || "—"}
                      </td>

                      <td className="px-5 py-5">
                        <p className="font-semibold text-slate-800">
                          {account.customer?.fullName || "—"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {account.customer?.customerNumber || ""}
                        </p>
                      </td>

                      <td className="px-5 py-5 capitalize text-slate-600">
                        {account.type?.replaceAll("_", " ") || "—"}
                      </td>

                      <td className="px-5 py-5 font-semibold text-slate-800">
                        {formatMoney(account.balance, account.currency)}
                      </td>

                      <td className="px-5 py-5 text-slate-600">
                        {account.branch?.name || "—"}
                      </td>

                      <td className="px-5 py-5">
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${getStatusStyle(account.status)}`}
                        >
                          {account.status || "Unknown"}
                        </span>
                      </td>

                      <td className="px-5 py-5 text-sm text-slate-600">
                        {formatDate(account.openedAt || account.createdAt)}
                      </td>

                      <td className="px-5 py-5">
                        <button
                          onClick={() => handleViewAccount(account._id)}
                          title="View account details"
                          className="rounded-lg p-2 text-amber-600 hover:bg-amber-50"
                        >
                          <Eye size={20} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col justify-between gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
              <p className="text-sm text-slate-500">
                Page {page} of {meta.totalPages || 1} ({totalAccounts} total records)
              </p>

              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={17} />
                  Previous
                </button>

                <button
                  disabled={page >= (meta.totalPages || 1)}
                  onClick={() => setPage((p) => p + 1)}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Create Account Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4">
          <div className="my-8 w-full max-w-xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Open New Bank Account
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Select a customer and account type.
                </p>
              </div>

              <button
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-5 p-6">
              {formError && (
                <div className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle size={19} className="shrink-0" />
                  {formError}
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Select Customer *
                </label>

                <select
                  required
                  value={form.customer}
                  onChange={(e) =>
                    setForm({ ...form, customer: e.target.value })
                  }
                  disabled={customerLoading}
                  className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                >
                  <option value="">
                    {customerLoading
                      ? "Loading customers..."
                      : "Choose a customer"}
                  </option>

                  {customers.map((customer) => (
                    <option key={customer._id} value={customer._id}>
                      {customer.fullName} ({customer.customerNumber})
                    </option>
                  ))}
                </select>

                {!customerLoading && customers.length === 0 && (
                  <p className="mt-2 text-xs text-amber-600">
                    No active assigned customers found.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Account Type *
                </label>

                <select
                  required
                  value={form.type}
                  onChange={(e) =>
                    setForm({ ...form, type: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                >
                  {ACCOUNT_TYPES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Opening Balance *
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.openingBalance}
                  onChange={(e) =>
                    setForm({ ...form, openingBalance: e.target.value })
                  }
                  placeholder="Enter opening balance"
                  className="w-full rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                />

                <p className="mt-2 text-xs text-slate-500">
                  Enter the amount in the default bank currency. Applicable
                  bank limits and approval rules will be validated by the server.
                </p>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-slate-200 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting || customerLoading || customers.length === 0}
                  className="flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-6 py-3 font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <LoaderCircle size={18} className="animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Plus size={18} />
                      Create Account
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Account Details Modal */}
      {selectedAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <h2 className="text-xl font-bold text-slate-900">
                Account Details
              </h2>

              <button
                onClick={() => setSelectedAccount(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={22} />
              </button>
            </div>

            <div className="space-y-6 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="rounded-full bg-amber-50 p-4 text-amber-600">
                    <CreditCard size={28} />
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {selectedAccount.accountNumber}
                    </h3>

                    <p className="mt-1 capitalize text-slate-500">
                      {selectedAccount.type?.replaceAll("_", " ")}
                    </p>
                  </div>
                </div>

                <span
                  className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${getStatusStyle(selectedAccount.status)}`}
                >
                  {selectedAccount.status}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 rounded-xl bg-slate-50 p-5 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-slate-500">Customer</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {selectedAccount.customer?.fullName || "—"}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">Customer ID</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {selectedAccount.customer?.customerNumber || "—"}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">Email</p>
                  <p className="mt-1 break-all font-semibold text-slate-800">
                    {selectedAccount.customer?.email || "—"}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">Branch</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {selectedAccount.branch?.name || "—"}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">Currency</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {selectedAccount.currency?.code || "—"}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">Balance</p>
                  <p className="mt-1 font-bold text-amber-700">
                    {formatMoney(
                      selectedAccount.balance,
                      selectedAccount.currency
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">Opened Date</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {formatDate(
                      selectedAccount.openedAt || selectedAccount.createdAt
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">Minimum Balance</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    Bank configured
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-lg bg-amber-50 p-4 text-sm text-amber-700">
                <User size={19} />
                Account status and administrative changes are managed by authorized administrators.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
