
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Wallet,
  RefreshCw,
  CreditCard,
  CalendarDays,
  CircleCheck,
  Clock,
  Ban,
  AlertCircle,
  Eye,
} from "lucide-react";

import api from "../../services/api";

const formatMoney = (amount, currency = "INR") => {
  const value = Number(amount || 0) / 100;

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(value);
};

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatusStyle = (status) => {
  switch (status?.toLowerCase()) {
    case "active":
      return {
        className: "bg-green-50 text-green-700",
        icon: CircleCheck,
      };

    case "pending":
      return {
        className: "bg-yellow-50 text-yellow-700",
        icon: Clock,
      };

    case "inactive":
    case "closed":
      return {
        className: "bg-gray-100 text-gray-600",
        icon: Ban,
      };

    default:
      return {
        className: "bg-red-50 text-red-700",
        icon: AlertCircle,
      };
  }
};

const MyAccounts = () => {
  const navigate = useNavigate();

  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAccounts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/customers/me/accounts");

      const result = response.data?.data;

      const accountList = Array.isArray(result)
        ? result
        : result?.items || result?.accounts || [];

      setAccounts(accountList);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your bank accounts. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const activeAccounts = accounts.filter(
    (account) => account.status?.toLowerCase() === "active"
  );

  const totalBalance = accounts
    .filter((account) => account.status?.toLowerCase() !== "inactive")
    .reduce((total, account) => {
      const currencyCode =
        typeof account.currency === "object"
          ? account.currency?.code
          : account.currency;

      return currencyCode === "INR"
        ? total + Number(account.balance || 0)
        : total;
    }, 0);

  const getCurrencyCode = (account) => {
    return typeof account.currency === "object"
      ? account.currency?.code || "INR"
      : account.currency || "INR";
  };

  const handleAccountDetails = (account) => {
    const accountId = account._id || account.id;

    if (!accountId) {
      setError("Account ID is missing. Unable to open account details.");
      return;
    }

    navigate(`/customer/accounts/${accountId}`);
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            className="mx-auto mb-3 animate-spin text-amber-600"
            size={32}
          />
          <p className="text-gray-500">
            Loading your accounts...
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
            My Accounts
          </h1>

          <p className="mt-1 text-gray-500">
            View and manage your bank accounts.
          </p>
        </div>

        <button
          onClick={fetchAccounts}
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

      {/* Account Summary */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Total Accounts
            </p>

            <div className="rounded-lg bg-amber-50 p-3 text-amber-600">
              <Wallet size={23} />
            </div>
          </div>

          <h2 className="mt-4 text-3xl font-bold text-slate-800">
            {accounts.length}
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Your registered bank accounts
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Active Accounts
            </p>

            <div className="rounded-lg bg-green-50 p-3 text-green-600">
              <CircleCheck size={23} />
            </div>
          </div>

          <h2 className="mt-4 text-3xl font-bold text-slate-800">
            {activeAccounts.length}
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Currently active accounts
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Total INR Balance
            </p>

            <div className="rounded-lg bg-amber-50 p-3 text-amber-600">
              <CreditCard size={23} />
            </div>
          </div>

          <h2 className="mt-4 text-3xl font-bold text-slate-800">
            {formatMoney(totalBalance)}
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Combined INR balance
          </p>
        </div>
      </div>

      {/* Accounts List */}
      <section>
        <div className="mb-5">
          <h2 className="text-xl font-semibold text-slate-800">
            Your Bank Accounts
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Complete overview of your registered accounts
          </p>
        </div>

        {accounts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
            <Wallet
              className="mx-auto mb-4 text-gray-400"
              size={42}
            />

            <h3 className="text-lg font-semibold text-slate-700">
              No Accounts Found
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              You don't have any bank accounts registered yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {accounts.map((account) => {
              const status = getStatusStyle(account.status);
              const StatusIcon = status.icon;
              const currency = getCurrencyCode(account);

              return (
                <div
                  key={
                    account._id ||
                    account.id ||
                    account.accountNumber
                  }
                  className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md"
                >
                  {/* Account Header */}
                  <div className="flex items-start justify-between gap-3 border-b border-gray-100 p-5">
                    <div className="flex items-center gap-4">
                      <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                        <CreditCard size={25} />
                      </div>

                      <div>
                        <h3 className="font-semibold text-slate-800">
                          {account.type || "Bank Account"}
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                          A/C: {account.accountNumber || "N/A"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${status.className}`}
                    >
                      <StatusIcon size={14} />
                      {account.status || "Unknown"}
                    </span>
                  </div>

                  {/* Account Balance */}
                  <div className="p-5">
                    <p className="text-sm text-gray-500">
                      Available Balance
                    </p>

                    <h2 className="mt-2 text-2xl font-bold text-slate-800">
                      {account.balanceFormatted ||
                        formatMoney(account.balance, currency)}
                    </h2>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 text-sm text-gray-500">
                      <span>
                        Currency: {currency}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <CalendarDays size={15} />

                        Opened:{" "}
                        {formatDate(
                          account.openedAt || account.createdAt
                        )}
                      </span>
                    </div>

                    {/* Account Details Button */}
                    <button
                      type="button"
                      onClick={() => handleAccountDetails(account)}
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 font-medium text-amber-700 transition hover:bg-amber-100"
                    >
                      <Eye size={17} />
                      Account Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default MyAccounts;
