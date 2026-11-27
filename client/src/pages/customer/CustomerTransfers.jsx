
import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import {
  ArrowLeftRight,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Wallet,
  Users,
  ShieldCheck,
  AlertCircle,
  CheckCircle,
  Clock,
  Send,
  X,
} from "lucide-react";

import api from "../../services/api";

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

const getCurrencyCode = (account) => {
  return typeof account.currency === "object"
    ? account.currency?.code || "INR"
    : account.currency || "INR";
};

const getStatusStyle = (status) => {
  switch (status?.toLowerCase()) {
    case "completed":
      return "bg-green-50 text-green-700";
    case "reversed":
      return "bg-purple-50 text-purple-700";
    default:
      return "bg-yellow-50 text-yellow-700";
  }
};

const CustomerTransfers = () => {
  const [accounts, setAccounts] = useState([]);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [transfers, setTransfers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Money safety: a lock that works instantly (state updates are not instant) and one
  // idempotency key per transfer. The same transfer retried (double click, timeout, slow
  // network) re-uses the key, so the server pays it only once.
  const inFlightRef = useRef(false);
  const attemptRef = useRef({ fingerprint: "", key: "" });
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [transferReference, setTransferReference] = useState("");

  const [transferMode, setTransferMode] = useState("beneficiary");

  const [form, setForm] = useState({
    fromAccount: "",
    beneficiary: "",
    toAccount: "",
    amount: "",
    description: "",
    password: "",
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [accountResponse, beneficiaryResponse, transferResponse] =
        await Promise.all([
          api.get("/customers/me/accounts"),
          api.get("/beneficiaries"),
          api.get("/transfers"),
        ]);

      const accountData = accountResponse.data?.data;
      const beneficiaryData = beneficiaryResponse.data?.data;
      const transferData = transferResponse.data?.data;

      const accountList = Array.isArray(accountData)
        ? accountData
        : accountData?.items || accountData?.accounts || [];

      const beneficiaryList = Array.isArray(beneficiaryData)
        ? beneficiaryData
        : beneficiaryData?.items || [];

      const transferList = Array.isArray(transferData)
        ? transferData
        : transferData?.items || [];

      setAccounts(accountList);
      setBeneficiaries(beneficiaryList);
      setTransfers(transferList);

      setForm((previous) => ({
        ...previous,
        fromAccount:
          previous.fromAccount ||
          accountList.find((account) => account.status === "active")?._id ||
          "",
      }));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load transfer information. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const activeAccounts = useMemo(
    () => accounts.filter((account) => account.status === "active"),
    [accounts]
  );

  const selectedAccount = accounts.find(
    (account) => String(account._id || account.id) === form.fromAccount
  );

  const ownDestinationAccounts = useMemo(() => {
    if (!selectedAccount) return [];

    const selectedCurrency = getCurrencyCode(selectedAccount);

    return activeAccounts.filter(
      (account) =>
        String(account._id || account.id) !== form.fromAccount &&
        getCurrencyCode(account) === selectedCurrency
    );
  }, [activeAccounts, selectedAccount, form.fromAccount]);

  const payableBeneficiaries = beneficiaries.filter(
    (beneficiary) => beneficiary.canTransfer
  );

  const selectedBeneficiary = beneficiaries.find(
    (beneficiary) =>
      String(beneficiary._id || beneficiary.id) === form.beneficiary
  );

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccessMessage("");
  };

  const handleModeChange = (mode) => {
    setTransferMode(mode);

    setForm((previous) => ({
      ...previous,
      beneficiary: "",
      toAccount: "",
    }));

    setError("");
    setSuccessMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccessMessage("");
    setTransferReference("");

    if (!form.fromAccount) {
      setError("Please select a source account.");
      return;
    }

    if (transferMode === "beneficiary" && !form.beneficiary) {
      setError("Please select a beneficiary.");
      return;
    }

    if (transferMode === "own" && !form.toAccount) {
      setError("Please select a destination account.");
      return;
    }

    if (!form.amount || Number(form.amount) <= 0) {
      setError("Please enter a valid transfer amount.");
      return;
    }

    if (!form.password) {
      setError("Please enter your password to confirm the transfer.");
      return;
    }

    if (!selectedAccount) {
      setError("Selected source account could not be found.");
      return;
    }

    if (inFlightRef.current) return; // a request for this form is already running
    inFlightRef.current = true;

    try {
      setSubmitting(true);

      const payload = {
        fromAccount: form.fromAccount,
        amount: form.amount,
        password: form.password,
      };

      if (transferMode === "beneficiary") {
        payload.beneficiary = form.beneficiary;
      } else {
        payload.toAccount = form.toAccount;
      }

      if (form.description.trim()) {
        payload.description = form.description.trim();
      }

      const fingerprint = JSON.stringify({ ...payload, password: undefined });
      if (attemptRef.current.fingerprint !== fingerprint) {
        attemptRef.current = {
          fingerprint,
          key:
            globalThis.crypto?.randomUUID?.() ||
            `transfer_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`,
        };
      }
      const idempotencyKey = attemptRef.current.key;

      const response = await api.post("/transfers", payload, {
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      });

      attemptRef.current = { fingerprint: "", key: "" }; // finished: the next transfer gets a new key
      const result = response.data?.data;
      const completedTransfer = result?.transfer || result;

      setSuccessMessage(
        response.data?.message || "Transfer completed successfully."
      );

      setTransferReference(completedTransfer?.reference || "");

      setForm((previous) => ({
        ...previous,
        amount: "",
        description: "",
        password: "",
        beneficiary: "",
        toAccount: "",
      }));

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Transfer failed. Please check your details and try again."
      );
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={32}
            className="mx-auto mb-3 animate-spin text-amber-600"
          />
          <p className="text-gray-500">
            Loading transfer information...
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
            Fund Transfers
          </h1>
          <p className="mt-1 text-gray-500">
            Transfer money securely to your own accounts or saved beneficiaries.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={submitting}
          className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          <AlertCircle size={20} className="mt-0.5 shrink-0" />
          <div className="flex-1 text-sm">{error}</div>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Success Message */}
      {successMessage && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-5 text-green-800">
          <div className="flex items-center gap-3">
            <CheckCircle size={23} />
            <h3 className="font-semibold">{successMessage}</h3>
          </div>

          {transferReference && (
            <p className="mt-2 text-sm">
              Transfer Reference:{" "}
              <span className="font-semibold">{transferReference}</span>
            </p>
          )}
        </div>
      )}

      {/* Transfer Form */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm xl:col-span-2">
          <div className="mb-6">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-amber-50 p-3 text-amber-600">
                <ArrowLeftRight size={23} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-800">
                  New Transfer
                </h2>
                <p className="text-sm text-gray-500">
                  Enter the details to transfer money.
                </p>
              </div>
            </div>
          </div>

          {/* Transfer Mode */}
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handleModeChange("beneficiary")}
              className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                transferMode === "beneficiary"
                  ? "border-amber-500 bg-amber-50"
                  : "border-gray-200 hover:bg-gray-50"
              }`}
            >
              <Users
                size={22}
                className={
                  transferMode === "beneficiary"
                    ? "text-amber-600"
                    : "text-gray-500"
                }
              />
              <div>
                <p className="font-semibold text-slate-800">
                  Beneficiary Transfer
                </p>
                <p className="text-xs text-gray-500">
                  Send to a saved beneficiary
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleModeChange("own")}
              className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                transferMode === "own"
                  ? "border-amber-500 bg-amber-50"
                  : "border-gray-200 hover:bg-gray-50"
              }`}
            >
              <Wallet
                size={22}
                className={
                  transferMode === "own"
                    ? "text-amber-600"
                    : "text-gray-500"
                }
              />
              <div>
                <p className="font-semibold text-slate-800">
                  Own Account Transfer
                </p>
                <p className="text-xs text-gray-500">
                  Transfer between your accounts
                </p>
              </div>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Source Account */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                From Account <span className="text-red-500">*</span>
              </label>

              <select
                name="fromAccount"
                value={form.fromAccount}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-amber-500"
              >
                <option value="">Select source account</option>

                {activeAccounts.map((account) => (
                  <option
                    key={account._id || account.id}
                    value={account._id || account.id}
                  >
                    {account.type} - {account.accountNumber} (
                    {account.balanceFormatted ||
                      formatMoney(
                        account.balance,
                        getCurrencyCode(account)
                      )}
                    )
                  </option>
                ))}
              </select>

              {selectedAccount && (
                <p className="mt-2 text-xs text-gray-500">
                  Available balance:{" "}
                  <span className="font-semibold text-amber-700">
                    {selectedAccount.balanceFormatted ||
                      formatMoney(
                        selectedAccount.balance,
                        getCurrencyCode(selectedAccount)
                      )}
                  </span>
                </p>
              )}
            </div>

            {/* Beneficiary or Own Destination */}
            {transferMode === "beneficiary" ? (
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Select Beneficiary <span className="text-red-500">*</span>
                </label>

                <select
                  name="beneficiary"
                  value={form.beneficiary}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-amber-500"
                >
                  <option value="">Select beneficiary</option>

                  {payableBeneficiaries.map((beneficiary) => (
                    <option
                      key={beneficiary._id || beneficiary.id}
                      value={beneficiary._id || beneficiary.id}
                    >
                      {beneficiary.nickname ||
                        beneficiary.accountHolderName} -{" "}
                      {beneficiary.accountNumberMasked ||
                        "Account ending unavailable"}
                    </option>
                  ))}
                </select>

                {selectedBeneficiary && (
                  <div className="mt-3 rounded-lg bg-gray-50 p-3 text-sm">
                    <p className="text-gray-500">Account Holder</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {selectedBeneficiary.accountHolderName}
                    </p>
                    <p className="mt-1 text-gray-500">
                      Account:{" "}
                      {selectedBeneficiary.accountNumberMasked || "****"}
                    </p>
                  </div>
                )}

                {beneficiaries.length === 0 && (
                  <p className="mt-2 text-sm text-orange-600">
                    You have no saved beneficiaries. Add a beneficiary first.
                  </p>
                )}

                {beneficiaries.length > 0 &&
                  payableBeneficiaries.length === 0 && (
                    <p className="mt-2 text-sm text-orange-600">
                      Your beneficiaries are still in their security waiting
                      period or are inactive.
                    </p>
                  )}
              </div>
            ) : (
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  To Account <span className="text-red-500">*</span>
                </label>

                <select
                  name="toAccount"
                  value={form.toAccount}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-amber-500"
                >
                  <option value="">Select destination account</option>

                  {ownDestinationAccounts.map((account) => (
                    <option
                      key={account._id || account.id}
                      value={account._id || account.id}
                    >
                      {account.type} - {account.accountNumber}
                    </option>
                  ))}
                </select>

                {ownDestinationAccounts.length === 0 && (
                  <p className="mt-2 text-sm text-orange-600">
                    No other active account with the same currency is available.
                  </p>
                )}
              </div>
            )}

            {/* Amount */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Transfer Amount <span className="text-red-500">*</span>
              </label>

              <div className="flex items-center rounded-lg border border-gray-200 focus-within:border-amber-500">
                <span className="border-r border-gray-200 px-4 py-3 text-gray-500">
                  {selectedAccount
                    ? typeof selectedAccount.currency === "object"
                      ? selectedAccount.currency?.symbol || getCurrencyCode(selectedAccount)
                      : getCurrencyCode(selectedAccount)
                    : "₹"}
                </span>

                <input
                  type="number"
                  name="amount"
                  value={form.amount}
                  onChange={handleChange}
                  min="0.01"
                  step="0.01"
                  placeholder="Enter amount"
                  required
                  className="w-full rounded-r-lg px-4 py-3 text-sm outline-none"
                />
              </div>

              <p className="mt-1 text-xs text-gray-400">
                Enter the amount in your selected account's currency.
              </p>
            </div>

            {/* Description */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Remarks (Optional)
              </label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={3}
                maxLength={200}
                placeholder="Enter transfer description..."
                className="w-full resize-none rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-amber-500"
              />

              <p className="mt-1 text-right text-xs text-gray-400">
                {form.description.length}/200
              </p>
            </div>

            {/* Password */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Confirm Your Password{" "}
                <span className="text-red-500">*</span>
              </label>

              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
                required
                maxLength={128}
                placeholder="Enter your login password"
                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-amber-500"
              />

              <p className="mt-1 text-xs text-gray-400">
                Your password is re-verified before the transfer is processed.
              </p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={
                submitting ||
                activeAccounts.length === 0 ||
                (transferMode === "beneficiary" &&
                  payableBeneficiaries.length === 0) ||
                (transferMode === "own" &&
                  ownDestinationAccounts.length === 0)
              }
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-600 px-5 py-3.5 font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <RefreshCw size={18} className="animate-spin" />
                  Processing Transfer...
                </>
              ) : (
                <>
                  <Send size={18} />
                  Transfer Money
                </>
              )}
            </button>
          </form>
        </section>

        {/* Security Information */}
        <aside className="space-y-5">
          <div className="rounded-xl border border-amber-100 bg-amber-50 p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-white p-2.5 text-amber-600">
                <ShieldCheck size={23} />
              </div>
              <h3 className="font-semibold text-slate-800">
                Secure Transfers
              </h3>
            </div>

            <ul className="mt-5 space-y-3 text-sm text-gray-600">
              <li className="flex gap-2">
                <CheckCircle size={17} className="shrink-0 text-green-600" />
                Password verification before transfer
              </li>
              <li className="flex gap-2">
                <CheckCircle size={17} className="shrink-0 text-green-600" />
                Duplicate request protection
              </li>
              <li className="flex gap-2">
                <CheckCircle size={17} className="shrink-0 text-green-600" />
                Secure balance updates
              </li>
              <li className="flex gap-2">
                <CheckCircle size={17} className="shrink-0 text-green-600" />
                Daily and per-transfer limits
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h3 className="font-semibold text-slate-800">
              Transfer Guidelines
            </h3>

            <ul className="mt-4 space-y-3 text-sm leading-6 text-gray-500">
              <li>
                • Only active accounts can send or receive transfers.
              </li>
              <li>
                • Both accounts must use the same currency.
              </li>
              <li>
                • Saved beneficiaries must complete the security waiting period.
              </li>
              <li>
                • Make sure all details are correct before submitting.
              </li>
            </ul>
          </div>
        </aside>
      </div>

      {/* Transfer History */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-5">
          <div>
            <h2 className="font-semibold text-slate-800">
              Transfer History
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Your sent and received bank transfers
            </p>
          </div>

          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-sm font-medium text-amber-700">
            {transfers.length} Records
          </span>
        </div>

        {transfers.length === 0 ? (
          <div className="p-10 text-center">
            <ArrowLeftRight
              size={40}
              className="mx-auto mb-3 text-gray-400"
            />
            <h3 className="font-semibold text-slate-700">
              No Transfers Found
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Your transfer history will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Reference</th>
                  <th className="px-5 py-4 font-semibold">Direction</th>
                  <th className="px-5 py-4 font-semibold">Amount</th>
                  <th className="px-5 py-4 font-semibold">Other Party</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 font-semibold">Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {transfers.map((transfer) => {
                  const isSent = transfer.direction === "sent";

                  const currency =
                    typeof transfer.currency === "object"
                      ? transfer.currency?.code || "INR"
                      : transfer.currency || "INR";

                  const otherParty = isSent
                    ? transfer.receiverCustomer?.fullName
                    : transfer.customer?.fullName;

                  return (
                    <tr
                      key={transfer._id || transfer.id || transfer.reference}
                      className="hover:bg-gray-50"
                    >
                      <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-800">
                        {transfer.reference || "N/A"}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={`flex items-center gap-2 text-sm font-medium ${
                            isSent ? "text-orange-600" : "text-green-600"
                          }`}
                        >
                          {isSent ? (
                            <ArrowUpRight size={17} />
                          ) : (
                            <ArrowDownLeft size={17} />
                          )}
                          {isSent ? "Sent" : "Received"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-800">
                        {transfer.amountFormatted ||
                          formatMoney(transfer.amount, currency)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-600">
                        {otherParty || "Own Account"}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${getStatusStyle(
                            transfer.status
                          )}`}
                        >
                          {transfer.status || "Unknown"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-500">
                        {formatDate(
                          transfer.completedAt || transfer.createdAt
                        )}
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

export default CustomerTransfers;
