
import { useCallback, useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  RefreshCw,
  Search,
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  Clock,
  Trash2,
  Edit3,
  X,
  Eye,
  EyeOff,
  Wallet,
  ArrowRight,
} from "lucide-react";

import api from "../../services/api";

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const CustomerBeneficiaries = () => {
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [inactiveBeneficiaries, setInactiveBeneficiaries] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [activeTab, setActiveTab] = useState("active");
  const [search, setSearch] = useState("");

  const [showAddForm, setShowAddForm] = useState(false);
  const [verifiedAccount, setVerifiedAccount] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    accountNumber: "",
    nickname: "",
    password: "",
  });

  const [editingId, setEditingId] = useState("");
  const [editNickname, setEditNickname] = useState("");

  const fetchBeneficiaries = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [activeResponse, inactiveResponse] = await Promise.all([
        api.get("/beneficiaries"),
        api.get("/beneficiaries", {
          params: { status: "inactive" },
        }),
      ]);

      const activeData = activeResponse.data?.data;
      const inactiveData = inactiveResponse.data?.data;

      setBeneficiaries(
        Array.isArray(activeData) ? activeData : activeData?.items || []
      );

      setInactiveBeneficiaries(
        Array.isArray(inactiveData)
          ? inactiveData
          : inactiveData?.items || []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load beneficiaries. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBeneficiaries();
  }, [fetchBeneficiaries]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (name === "accountNumber") {
      setVerifiedAccount(null);
    }

    setError("");
    setSuccessMessage("");
  };

  const resetForm = () => {
    setForm({
      accountNumber: "",
      nickname: "",
      password: "",
    });

    setVerifiedAccount(null);
    setShowPassword(false);
    setShowAddForm(false);
  };

  const handleVerifyAccount = async (event) => {
    event.preventDefault();

    setError("");
    setSuccessMessage("");
    setVerifiedAccount(null);

    if (!/^\d{12}$/.test(form.accountNumber.trim())) {
      setError("Please enter a valid 12-digit account number.");
      return;
    }

    try {
      setVerifying(true);

      const response = await api.post("/beneficiaries/verify", {
        accountNumber: form.accountNumber.trim(),
      });

      setVerifiedAccount(response.data?.data);
      setSuccessMessage("Account verified successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to verify this account."
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleAddBeneficiary = async (event) => {
    event.preventDefault();

    setError("");
    setSuccessMessage("");

    if (!verifiedAccount) {
      setError("Please verify the account number first.");
      return;
    }

    if (!form.password) {
      setError("Please enter your password to confirm.");
      return;
    }

    try {
      setSubmitting(true);

      await api.post("/beneficiaries", {
        accountNumber: form.accountNumber.trim(),
        nickname: form.nickname.trim() || undefined,
        password: form.password,
      });

      setSuccessMessage(
        "Beneficiary added successfully. Transfers will be available after the security waiting period."
      );

      resetForm();
      await fetchBeneficiaries();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to add beneficiary."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateNickname = async (id) => {
    if (!editNickname.trim()) {
      setError("Please enter a valid nickname.");
      return;
    }

    try {
      setError("");
      setSuccessMessage("");
      setSubmitting(true);

      await api.patch(`/beneficiaries/${id}`, {
        nickname: editNickname.trim(),
      });

      setSuccessMessage("Beneficiary nickname updated successfully.");
      setEditingId("");
      setEditNickname("");

      await fetchBeneficiaries();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update beneficiary."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (beneficiary) => {
    const confirmed = window.confirm(
      `Are you sure you want to remove ${
        beneficiary.nickname ||
        beneficiary.accountHolderName ||
        "this beneficiary"
      }?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccessMessage("");
      setSubmitting(true);

      await api.delete(`/beneficiaries/${beneficiary._id}`);

      setSuccessMessage("Beneficiary removed successfully.");

      await fetchBeneficiaries();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to remove beneficiary."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const displayedBeneficiaries =
    activeTab === "active"
      ? beneficiaries
      : inactiveBeneficiaries;

  const filteredBeneficiaries = displayedBeneficiaries.filter(
    (beneficiary) => {
      const searchText = search.toLowerCase();

      return (
        beneficiary.accountHolderName
          ?.toLowerCase()
          .includes(searchText) ||
        beneficiary.nickname
          ?.toLowerCase()
          .includes(searchText) ||
        beneficiary.accountNumberMasked
          ?.toLowerCase()
          .includes(searchText)
      );
    }
  );

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={32}
            className="mx-auto mb-3 animate-spin text-amber-600"
          />
          <p className="text-gray-500">
            Loading beneficiaries...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            My Beneficiaries
          </h1>

          <p className="mt-1 text-gray-500">
            Manage your saved bank transfer beneficiaries.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={fetchBeneficiaries}
            disabled={submitting}
            className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 font-medium text-slate-700 hover:bg-gray-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <button
            onClick={() => {
              setShowAddForm(!showAddForm);
              setError("");
              setSuccessMessage("");
            }}
            className="flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 font-semibold text-white transition hover:bg-amber-700"
          >
            <UserPlus size={18} />
            Add Beneficiary
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          <AlertCircle size={20} className="mt-0.5 shrink-0" />

          <p className="flex-1 text-sm">{error}</p>

          <button
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
          <CheckCircle size={20} className="mt-0.5 shrink-0" />

          <p className="flex-1 text-sm">{successMessage}</p>

          <button
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss success message"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">
                Active Beneficiaries
              </p>

              <h2 className="mt-3 text-3xl font-bold text-slate-800">
                {beneficiaries.length}
              </h2>
            </div>

            <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
              <Users size={25} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">
                Inactive Beneficiaries
              </p>

              <h2 className="mt-3 text-3xl font-bold text-slate-800">
                {inactiveBeneficiaries.length}
              </h2>
            </div>

            <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
              <Clock size={25} />
            </div>
          </div>
        </div>
      </div>

      {/* Add Beneficiary Form */}
      {showAddForm && (
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-800">
                Add New Beneficiary
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Verify the recipient account before saving.
              </p>
            </div>

            <button
              onClick={resetForm}
              className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              aria-label="Close form"
            >
              <X size={20} />
            </button>
          </div>

          <form
            onSubmit={handleVerifyAccount}
            className="space-y-5"
          >
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Bank Account Number
                <span className="text-red-500"> *</span>
              </label>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  name="accountNumber"
                  value={form.accountNumber}
                  onChange={handleChange}
                  maxLength={12}
                  inputMode="numeric"
                  pattern="[0-9]{12}"
                  placeholder="Enter 12-digit account number"
                  required
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 outline-none focus:border-amber-500"
                />

                <button
                  type="submit"
                  disabled={verifying || form.accountNumber.length !== 12}
                  className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-800 px-5 py-3 font-medium text-white hover:bg-slate-900 disabled:opacity-50"
                >
                  {verifying ? (
                    <RefreshCw size={17} className="animate-spin" />
                  ) : (
                    <Search size={17} />
                  )}
                  Verify Account
                </button>
              </div>

              <p className="mt-2 text-xs text-gray-400">
                Enter the recipient's 12-digit Paramount Bank account number.
              </p>
            </div>
          </form>

          {/* Verified Account */}
          {verifiedAccount && (
            <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-5">
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle size={21} />

                <h3 className="font-semibold">
                  Account Verified
                </h3>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-500">
                    Account Holder
                  </p>

                  <p className="mt-1 font-semibold text-slate-800">
                    {verifiedAccount.accountHolderName}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">
                    Account Number
                  </p>

                  <p className="mt-1 font-semibold text-slate-800">
                    {verifiedAccount.accountNumber}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">
                    Currency
                  </p>

                  <p className="mt-1 font-semibold text-slate-800">
                    {verifiedAccount.currency}
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleAddBeneficiary}
                className="mt-5 space-y-5 border-t border-green-200 pt-5"
              >
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Beneficiary Nickname (Optional)
                  </label>

                  <input
                    type="text"
                    name="nickname"
                    value={form.nickname}
                    onChange={handleChange}
                    maxLength={50}
                    placeholder="e.g. Father, Brother, Friend"
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Confirm Your Password
                    <span className="text-red-500"> *</span>
                  </label>

                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      autoComplete="current-password"
                      maxLength={128}
                      required
                      placeholder="Enter your login password"
                      className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 pr-12 outline-none focus:border-amber-500"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? (
                        <EyeOff size={19} />
                      ) : (
                        <Eye size={19} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-lg border border-gray-200 px-5 py-3 font-medium text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-5 py-3 font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                  >
                    {submitting ? (
                      <RefreshCw size={17} className="animate-spin" />
                    ) : (
                      <UserPlus size={17} />
                    )}
                    Save Beneficiary
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      )}

      {/* Security Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-100 bg-amber-50 p-5">
        <ShieldCheck size={24} className="shrink-0 text-amber-600" />

        <div>
          <h3 className="font-semibold text-slate-800">
            Beneficiary Security
          </h3>

          <p className="mt-1 text-sm leading-6 text-gray-600">
            For your security, newly added beneficiaries have a waiting
            period configured by the bank. Money transfers are allowed
            only after this period is completed. Your password is
            required when adding a beneficiary.
          </p>
        </div>
      </div>

      {/* Beneficiary List */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-slate-800">
              Saved Beneficiaries
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Manage your saved recipient accounts.
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search beneficiaries..."
              className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-6 border-b border-gray-100 px-5">
          <button
            onClick={() => setActiveTab("active")}
            className={`border-b-2 py-4 text-sm font-medium ${
              activeTab === "active"
                ? "border-amber-600 text-amber-700"
                : "border-transparent text-gray-500"
            }`}
          >
            Active ({beneficiaries.length})
          </button>

          <button
            onClick={() => setActiveTab("inactive")}
            className={`border-b-2 py-4 text-sm font-medium ${
              activeTab === "inactive"
                ? "border-amber-600 text-amber-700"
                : "border-transparent text-gray-500"
            }`}
          >
            Inactive ({inactiveBeneficiaries.length})
          </button>
        </div>

        {filteredBeneficiaries.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <Users
              size={42}
              className="mx-auto mb-3 text-gray-300"
            />

            <h3 className="font-semibold text-slate-700">
              No Beneficiaries Found
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              {search
                ? "Try a different search term."
                : activeTab === "active"
                  ? "Add your first beneficiary to start making transfers."
                  : "You have no inactive beneficiaries."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredBeneficiaries.map((beneficiary) => {
              const id = beneficiary._id || beneficiary.id;
              const isInactive = beneficiary.status === "inactive";

              return (
                <div
                  key={id}
                  className="flex flex-col justify-between gap-5 p-5 transition hover:bg-gray-50 lg:flex-row lg:items-center"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                      <Wallet size={23} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-800">
                        {beneficiary.nickname ||
                          beneficiary.accountHolderName}
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        {beneficiary.accountHolderName}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        Account:{" "}
                        {beneficiary.accountNumberMasked || "****"}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        Added: {formatDate(beneficiary.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {!isInactive && beneficiary.canTransfer ? (
                      <span className="flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
                        <CheckCircle size={14} />
                        Ready to Transfer
                      </span>
                    ) : isInactive ? (
                      <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600">
                        Inactive
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700">
                        <Clock size={14} />
                        Waiting Period
                      </span>
                    )}

                    {!isInactive && (
                      <>
                        <button
                          onClick={() => {
                            setEditingId(id);
                            setEditNickname(beneficiary.nickname || "");
                            setError("");
                            setSuccessMessage("");
                          }}
                          disabled={submitting}
                          className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                        >
                          <Edit3 size={15} />
                          Edit
                        </button>

                        <button
                          onClick={() => handleRemove(beneficiary)}
                          disabled={submitting}
                          className="flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 size={15} />
                          Remove
                        </button>
                      </>
                    )}
                  </div>

                  {editingId === id && (
                    <div className="w-full rounded-lg border border-amber-100 bg-amber-50 p-4">
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Update Nickname
                      </label>

                      <input
                        type="text"
                        value={editNickname}
                        onChange={(event) =>
                          setEditNickname(event.target.value)
                        }
                        maxLength={50}
                        placeholder="Enter nickname"
                        className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 outline-none focus:border-amber-500"
                      />

                      <div className="mt-3 flex gap-2">
                        <button
                          onClick={() => handleUpdateNickname(id)}
                          disabled={submitting}
                          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
                        >
                          Save
                        </button>

                        <button
                          onClick={() => {
                            setEditingId("");
                            setEditNickname("");
                          }}
                          className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default CustomerBeneficiaries;
