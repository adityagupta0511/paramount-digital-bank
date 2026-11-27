import { useEffect, useState } from "react";
import {
  Coins,
  Plus,
  RefreshCw,
  Search,
  Pencil,
  Power,
  Star,
  X,
  Save,
  AlertCircle,
  LoaderCircle,
  CheckCircle2,
  CircleDollarSign,
  ArrowRightLeft,
} from "lucide-react";

import api from "../../services/api";

const initialForm = {
  code: "INR",
  name: "Indian Rupee",
  symbol: "₹",
  decimals: "2",
  exchangeRate: "",
  rateSource: "",
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100";

const labelClass =
  "mb-1.5 block text-sm font-semibold text-slate-700";

const SectionTitle = ({ children }) => (
  <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-500">
    {children}
  </h3>
);

const formatDate = (date) => {
  if (!date) return "Not updated";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not updated";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const CurrencyBadge = ({ currency }) => (
  <div className="flex flex-wrap items-center gap-2">
    {currency.isDefault && (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
        <Star size={12} fill="currentColor" />
        Default
      </span>
    )}

    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
        currency.status === "active"
          ? "bg-green-50 text-green-700"
          : "bg-red-50 text-red-700"
      }`}
    >
      {currency.status === "active" ? "Active" : "Inactive"}
    </span>
  </div>
);

const Currency = () => {
  const [currencies, setCurrencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingCurrency, setEditingCurrency] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const fetchCurrencies = async () => {
    try {
      setError("");
      setLoading(true);

      const response = await api.get("/currencies");

      setCurrencies(
        Array.isArray(response.data?.data)
          ? response.data.data
          : []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load currencies."
      );
      setCurrencies([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCurrencies();
  }, []);

  const filteredCurrencies = currencies.filter((currency) => {
    const query = searchInput.trim().toLowerCase();

    const matchesSearch =
      !query ||
      currency.code?.toLowerCase().includes(query) ||
      currency.name?.toLowerCase().includes(query) ||
      currency.symbol?.toLowerCase().includes(query);

    const matchesStatus =
      !status || currency.status === status;

    return matchesSearch && matchesStatus;
  });

  const activeCount = currencies.filter(
    (currency) => currency.status === "active"
  ).length;

  const inactiveCount = currencies.filter(
    (currency) => currency.status === "inactive"
  ).length;

  const defaultCurrency = currencies.find(
    (currency) => currency.isDefault
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchCurrencies();
  };

  const openCreateForm = () => {
    setEditingCurrency(null);
    setForm(initialForm);
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (currency) => {
    setEditingCurrency(currency);

    setForm({
      code: currency.code || "",
      name: currency.name || "",
      symbol: currency.symbol || "",
      decimals: String(currency.decimals ?? 2),
      exchangeRate:
        currency.exchangeRate !== undefined &&
        currency.exchangeRate !== null
          ? String(currency.exchangeRate)
          : "",
      rateSource: currency.rateSource || "",
    });

    setFormError("");
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingCurrency(null);
    setForm(initialForm);
    setFormError("");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setFormError("");
    setError("");
    setSuccessMessage("");

    const payload = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      symbol: form.symbol.trim(),
      decimals: Number(form.decimals),
    };

    if (form.exchangeRate.trim() !== "") {
      const rate = Number(form.exchangeRate);

      if (!Number.isFinite(rate) || rate <= 0) {
        setFormError("Exchange rate must be greater than zero.");
        return;
      }

      payload.exchangeRate = rate;
    }

    if (form.rateSource.trim()) {
      payload.rateSource = form.rateSource.trim();
    }

    try {
      setSaving(true);

      if (editingCurrency) {
        await api.patch(
          `/currencies/${editingCurrency._id}`,
          payload
        );

        setSuccessMessage("Currency updated successfully.");
      } else {
        await api.post("/currencies", payload);

        setSuccessMessage("Currency created successfully.");
      }

      setShowForm(false);
      setEditingCurrency(null);
      setForm(initialForm);

      await fetchCurrencies();
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          "Unable to save currency."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (currency) => {
    const nextStatus =
      currency.status === "active" ? "inactive" : "active";

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus === "active" ? "activate" : "deactivate"
      } ${currency.name} (${currency.code})?`
    );

    if (!confirmed) return;

    setError("");
    setSuccessMessage("");

    try {
      await api.patch(`/currencies/${currency._id}/status`, {
        status: nextStatus,
      });

      setSuccessMessage(
        `${currency.code} ${
          nextStatus === "active" ? "activated" : "deactivated"
        } successfully.`
      );

      await fetchCurrencies();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update currency status."
      );
    }
  };

  const handleSetDefault = async (currency) => {
    if (currency.isDefault) return;

    const confirmed = window.confirm(
      `Set ${currency.name} (${currency.code}) as the default bank currency?`
    );

    if (!confirmed) return;

    setError("");
    setSuccessMessage("");

    try {
      await api.put(`/currencies/${currency._id}/default`);

      setSuccessMessage(
        `${currency.code} is now the default currency.`
      );

      await fetchCurrencies();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to change default currency."
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Coins className="text-amber-600" size={26} />
            <h1 className="text-2xl font-bold text-slate-800">
              Currency Management
            </h1>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Manage bank currencies, exchange rates and default currency settings.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-amber-700"
          >
            <Plus size={18} />
            Add Currency
          </button>
        </div>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} />
            {successMessage}
          </div>

          <button
            type="button"
            onClick={() => setSuccessMessage("")}
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Currencies</p>
              <h2 className="mt-2 text-2xl font-bold text-slate-800">
                {currencies.length}
              </h2>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
              <Coins size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Active Currencies</p>
              <h2 className="mt-2 text-2xl font-bold text-green-600">
                {activeCount}
              </h2>
            </div>
            <div className="rounded-xl bg-green-50 p-3 text-green-600">
              <CheckCircle2 size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Inactive Currencies</p>
              <h2 className="mt-2 text-2xl font-bold text-red-600">
                {inactiveCount}
              </h2>
            </div>
            <div className="rounded-xl bg-red-50 p-3 text-red-600">
              <Power size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Default Currency</p>
              <h2 className="mt-2 text-2xl font-bold text-amber-600">
                {defaultCurrency?.code || "Not set"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {defaultCurrency?.name || "No default currency"}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
              <Star size={23} />
            </div>
          </div>
        </div>
      </div>

      {/* Default Currency Information */}
      {defaultCurrency && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white p-3 text-amber-600">
              <CircleDollarSign size={24} />
            </div>

            <div>
              <p className="text-sm font-bold text-slate-800">
                Bank Default Currency
              </p>
              <p className="text-sm text-slate-600">
                {defaultCurrency.name} ({defaultCurrency.code}) · {defaultCurrency.symbol}
              </p>
            </div>
          </div>

          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-amber-700">
            <Star size={13} fill="currentColor" />
            Currently Default
          </span>
        </div>
      )}

      {/* Search and Filter */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search currency by name, code or symbol..."
              className={`${inputClass} pl-10`}
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={`${inputClass} sm:w-48`}
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Currency Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-bold text-slate-800">
            All Currencies
          </h2>

          <span className="text-xs text-slate-500">
            {filteredCurrencies.length} records
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <LoaderCircle size={24} className="mr-2 animate-spin" />
            Loading currencies...
          </div>
        ) : filteredCurrencies.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Coins
              size={42}
              className="mx-auto mb-3 text-slate-300"
            />

            <h3 className="font-semibold text-slate-700">
              No currencies found
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Add your first currency using the Add Currency button.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Currency</th>
                  <th className="px-5 py-4">Code / Symbol</th>
                  <th className="px-5 py-4">Decimals</th>
                  <th className="px-5 py-4">Exchange Rate</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredCurrencies.map((currency) => (
                  <tr
                    key={currency._id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-lg font-bold text-amber-700">
                          {currency.symbol}
                        </div>

                        <div>
                          <p className="font-semibold text-slate-800">
                            {currency.name}
                          </p>
                          <CurrencyBadge currency={currency} />
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {currency.code}
                      </p>
                      <p className="text-xs text-slate-500">
                        {currency.symbol}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {currency.decimals}
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-slate-700">
                        {currency.exchangeRate != null
                          ? Number(currency.exchangeRate).toLocaleString("en-IN")
                          : "Not configured"}
                      </p>
                      <p className="text-xs text-slate-500">
                        Updated: {formatDate(currency.rateUpdatedAt)}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          currency.status === "active"
                            ? "bg-green-50 text-green-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {currency.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        {!currency.isDefault &&
                          currency.status === "active" && (
                            <button
                              type="button"
                              title="Set as default currency"
                              onClick={() => handleSetDefault(currency)}
                              className="rounded-lg p-2 text-amber-600 hover:bg-amber-50"
                            >
                              <Star size={17} />
                            </button>
                          )}

                        <button
                          type="button"
                          title="Edit currency"
                          onClick={() => openEditForm(currency)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          title={
                            currency.status === "active"
                              ? "Deactivate currency"
                              : "Activate currency"
                          }
                          onClick={() => handleStatusChange(currency)}
                          disabled={
                            currency.isDefault &&
                            currency.status === "active"
                          }
                          className={`rounded-lg p-2 disabled:cursor-not-allowed disabled:opacity-30 ${
                            currency.status === "active"
                              ? "text-red-500 hover:bg-red-50"
                              : "text-green-600 hover:bg-green-50"
                          }`}
                        >
                          <Power size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Exchange Rate Information */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
            <ArrowRightLeft size={21} />
          </div>

          <div>
            <h3 className="font-bold text-slate-800">
              Exchange Rate Information
            </h3>

            <p className="mt-1 text-sm leading-6 text-slate-500">
              Exchange rate represents how many units of the current default
              currency equal one unit of the listed currency. Rates are
              maintained manually through this page. The system displays the
              last updated date when a rate is configured.
            </p>
          </div>
        </div>
      </div>

      {/* Add / Edit Currency Modal */}
      {showForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  {editingCurrency ? "Edit Currency" : "Add New Currency"}
                </h2>

                <p className="text-xs text-slate-500">
                  Enter currency information below.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 p-6">
              {formError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  {formError}
                </div>
              )}

              <section>
                <SectionTitle>Basic Information</SectionTitle>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      Currency Code *
                    </label>

                    <input
                      name="code"
                      value={form.code}
                      onChange={handleChange}
                      required
                      minLength={3}
                      maxLength={3}
                      pattern="[A-Za-z]{3}"
                      placeholder="INR"
                      className={inputClass}
                    />

                    <p className="mt-1 text-xs text-slate-400">
                      Three-letter ISO currency code.
                    </p>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Currency Name *
                    </label>

                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      required
                      minLength={2}
                      maxLength={60}
                      placeholder="Indian Rupee"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Currency Symbol *
                    </label>

                    <input
                      name="symbol"
                      value={form.symbol}
                      onChange={handleChange}
                      required
                      maxLength={5}
                      placeholder="₹"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Decimal Places *
                    </label>

                    <select
                      name="decimals"
                      value={form.decimals}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    >
                      {[0, 1, 2, 3, 4].map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>

              <section>
                <SectionTitle>Exchange Rate</SectionTitle>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      Exchange Rate
                    </label>

                    <input
                      type="number"
                      name="exchangeRate"
                      value={form.exchangeRate}
                      onChange={handleChange}
                      min="0.000001"
                      step="any"
                      placeholder="e.g. 1"
                      className={inputClass}
                    />

                    <p className="mt-1 text-xs text-slate-400">
                      Optional. Must be greater than zero.
                    </p>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Rate Source
                    </label>

                    <input
                      name="rateSource"
                      value={form.rateSource}
                      onChange={handleChange}
                      maxLength={100}
                      placeholder="e.g. Manual"
                      className={inputClass}
                    />
                  </div>
                </div>
              </section>

              {editingCurrency && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                  Currency code and decimal places cannot be changed after
                  bank accounts start using this currency.
                </div>
              )}

              {!editingCurrency && currencies.length === 0 && (
                <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                  This is the first currency. The backend will automatically
                  make it the default currency.
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  {saving ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <Save size={17} />
                  )}

                  {saving
                    ? "Saving..."
                    : editingCurrency
                      ? "Update Currency"
                      : "Create Currency"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Currency;
