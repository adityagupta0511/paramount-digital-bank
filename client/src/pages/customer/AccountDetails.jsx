
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  CreditCard,
  CalendarDays,
  Wallet,
  UserRound,
  Building2,
  Hash,
  AlertCircle,
} from "lucide-react";

import api from "../../services/api";
import { StatementCard } from "../../components/common/StatementCard";

const formatMoney = (amount, currency = "INR") => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(Number(amount || 0) / 100);
};

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const AccountDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAccount = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(`/customers/me/accounts/${id}`);

      const result = response.data?.data;

      setAccount(
        result?.account || result?.item || result
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load account details. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchAccount();
  }, [fetchAccount]);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={32}
            className="mx-auto mb-3 animate-spin text-amber-600"
          />
          <p className="text-gray-500">Loading account details...</p>
        </div>
      </div>
    );
  }

  if (error || !account) {
    return (
      <div className="space-y-5">
        <button
          onClick={() => navigate("/customer/accounts")}
          className="flex items-center gap-2 text-amber-700 hover:text-amber-800"
        >
          <ArrowLeft size={18} />
          Back to My Accounts
        </button>

        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle size={20} />
            Unable to load account
          </div>
          <p className="mt-2 text-sm">
            {error || "Account not found."}
          </p>

          <button
            onClick={fetchAccount}
            className="mt-4 rounded-lg bg-red-100 px-4 py-2 text-sm font-medium hover:bg-red-200"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const currency =
    typeof account.currency === "object"
      ? account.currency?.code || "INR"
      : account.currency || "INR";

  const status = account.status || "Unknown";

  const details = [
    {
      label: "Account Number",
      value: account.accountNumber || "N/A",
      icon: Hash,
    },
    {
      label: "Account Type",
      value: account.type || "N/A",
      icon: CreditCard,
    },
    {
      label: "Currency",
      value: currency,
      icon: Wallet,
    },
    {
      label: "Account Status",
      value: status,
      icon: CreditCard,
    },
    {
      label: "Opening Date",
      value: formatDate(account.openedAt || account.createdAt),
      icon: CalendarDays,
    },
    {
      label: "Branch",
      value:
        account.branch?.name ||
        account.branch?.branchName ||
        "N/A",
      icon: Building2,
    },
  ];

  return (
    <div className="space-y-7">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate("/customer/accounts")}
          className="mb-4 flex items-center gap-2 text-sm font-medium text-amber-700 hover:text-amber-800"
        >
          <ArrowLeft size={18} />
          Back to My Accounts
        </button>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Account Details
            </h1>
            <p className="mt-1 text-gray-500">
              View complete information about your bank account.
            </p>
          </div>

          <button
            onClick={fetchAccount}
            className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 font-medium text-slate-700 hover:bg-gray-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>
      </div>

      {/* Balance Card */}
      <div className="overflow-hidden rounded-xl bg-gradient-to-r from-amber-700 to-amber-500 p-6 text-white shadow-md sm:p-8">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white/15 p-3">
            <Wallet size={27} />
          </div>
          <div>
            <p className="text-sm text-amber-50">
              Available Balance
            </p>
            <p className="mt-1 text-3xl font-bold">
              {account.balanceFormatted ||
                formatMoney(account.balance, currency)}
            </p>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/20 pt-5">
          <div>
            <p className="text-xs text-amber-100">Account Number</p>
            <p className="mt-1 font-semibold">
              {account.accountNumber || "N/A"}
            </p>
          </div>

          <span className="rounded-full bg-white/15 px-4 py-2 text-sm font-semibold capitalize">
            {status}
          </span>
        </div>
      </div>

      {/* Account Information */}
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-lg bg-amber-50 p-2.5 text-amber-600">
            <CreditCard size={22} />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              Account Information
            </h2>
            <p className="text-sm text-gray-500">
              Your registered account information
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {details.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="flex items-start gap-3 border-b border-gray-100 pb-4"
              >
                <div className="rounded-lg bg-gray-50 p-2 text-gray-500">
                  <Icon size={19} />
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    {item.label}
                  </p>
                  <p className="mt-1 font-semibold capitalize text-slate-800">
                    {item.value}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {(account?._id || account?.id) && <StatementCard accountId={account._id || account.id} />}
    </div>
  );
};

export default AccountDetails;
