import { useCallback, useEffect, useState } from "react";
import {
  Settings,
  ShieldCheck,
  Wallet,
  ArrowLeftRight,
  ClipboardCheck,
  Bell,
  Save,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import api from "../../services/api";

const SECTIONS = [
  { id: "security", title: "Security Settings", description: "Configure login protection and beneficiary cooling period.", icon: ShieldCheck },
  { id: "accountRules", title: "Account Rules", description: "Set minimum opening and minimum account balance.", icon: Wallet },
  { id: "transactionLimits", title: "Transaction Limits", description: "Set maximum transaction amounts.", icon: ArrowLeftRight },
  { id: "approvals", title: "Approval Thresholds", description: "Set employee transaction amounts that require admin approval.", icon: ClipboardCheck },
  { id: "notifications", title: "Notification Settings", description: "Enable or disable customer notification channels.", icon: Bell },
];

const DEFAULTS = {
  security: {
    maxLoginAttempts: 5,
    lockMinutes: 15,
    beneficiaryCoolingMinutes: 0,
  },
  accountRules: {
    minOpeningBalance: 0,
    minBalance: 0,
  },
  transactionLimits: {
    maxPerTransfer: 50000000,
    maxDailyTransfer: 100000000,
    maxPerWithdrawal: 20000000,
    maxPerDeposit: 100000000,
  },
  approvals: {
    depositThreshold: 1000000,
    withdrawalThreshold: 1000000,
    accountOpeningThreshold: 1000000,
  },
  notifications: {
    emailEnabled: false,
    inAppEnabled: true,
  },
};

const MONEY_FIELDS = new Set([
  "minOpeningBalance",
  "minBalance",
  "maxPerTransfer",
  "maxDailyTransfer",
  "maxPerWithdrawal",
  "maxPerDeposit",
  "depositThreshold",
  "withdrawalThreshold",
  "accountOpeningThreshold",
]);

const LABELS = {
  maxLoginAttempts: "Maximum Login Attempts",
  lockMinutes: "Account Lock Duration (minutes)",
  beneficiaryCoolingMinutes: "Beneficiary Cooling Period (minutes)",
  minOpeningBalance: "Minimum Opening Balance (₹)",
  minBalance: "Minimum Account Balance (₹)",
  maxPerTransfer: "Maximum Per Transfer (₹)",
  maxDailyTransfer: "Maximum Daily Transfer (₹)",
  maxPerWithdrawal: "Maximum Per Withdrawal (₹)",
  maxPerDeposit: "Maximum Per Deposit (₹)",
  depositThreshold: "Deposit Approval Threshold (₹)",
  withdrawalThreshold: "Withdrawal Approval Threshold (₹)",
  accountOpeningThreshold: "Account Opening Approval Threshold (₹)",
  emailEnabled: "Email Notifications",
  inAppEnabled: "In-App Notifications",
};

const LIMITS = {
  maxLoginAttempts: 20,
  lockMinutes: 1440,
  beneficiaryCoolingMinutes: 10080,
};

// Yes/no settings must stay real booleans. As text, "false" is truthy in JavaScript, which made a
// disabled setting look enabled and silently switched it on at the next save.
const toDisplayValue = (key, value) => {
  if (key === "emailEnabled" || key === "inAppEnabled") return Boolean(value);
  return MONEY_FIELDS.has(key) ? (Number(value || 0) / 100).toString() : String(value ?? "");
};

const toApiValue = (key, value) => {
  if (MONEY_FIELDS.has(key)) {
    const amount = Number(value);
    return Math.round(amount * 100);
  }
  if (key === "emailEnabled" || key === "inAppEnabled") return Boolean(value);
  return Number(value);
};

const AdminSettings = () => {
  const [settings, setSettings] = useState(DEFAULTS);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/admin/settings");
      const data = response.data?.data || {};
      const merged = {
        security: { ...DEFAULTS.security, ...(data.security || {}) },
        accountRules: { ...DEFAULTS.accountRules, ...(data.accountRules || {}) },
        transactionLimits: { ...DEFAULTS.transactionLimits, ...(data.transactionLimits || {}) },
        approvals: { ...DEFAULTS.approvals, ...(data.approvals || {}) },
        notifications: { ...DEFAULTS.notifications, ...(data.notifications || {}) },
      };
      setSettings(merged);
      const displayForm = {};
      Object.entries(merged).forEach(([section, values]) => {
        Object.entries(values).forEach(([key, value]) => {
          displayForm[`${section}.${key}`] = toDisplayValue(key, value);
        });
      });
      setForm(displayForm);
    } catch (err) {
      console.error("Failed to load admin settings:", err);
      setError(err.response?.data?.message || "Unable to load settings. Please check your access and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleChange = (section, key, value) => {
    setForm((previous) => ({ ...previous, [`${section}.${key}`]: value }));
    setSuccess("");
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const payload = {};
    for (const [section, values] of Object.entries(settings)) {
      payload[section] = {};
      for (const key of Object.keys(values)) {
        const raw = form[`${section}.${key}`];
        if (key === "emailEnabled" || key === "inAppEnabled") {
          payload[section][key] = Boolean(raw);
          continue;
        }
        if (raw === "" || !Number.isFinite(Number(raw)) || Number(raw) < 0) {
          setError(`${LABELS[key]} must be a valid number greater than or equal to 0.`);
          return;
        }
        if (MONEY_FIELDS.has(key) && !/^\d+(\.\d{1,2})?$/.test(String(raw))) {
          setError(`${LABELS[key]} must have at most 2 decimal places.`);
          return;
        }
        if (!MONEY_FIELDS.has(key) && !Number.isInteger(Number(raw))) {
          setError(`${LABELS[key]} must be a whole number.`);
          return;
        }
        if (LIMITS[key] !== undefined && Number(raw) > LIMITS[key]) {
          setError(`${LABELS[key]} cannot be greater than ${LIMITS[key]}.`);
          return;
        }
        payload[section][key] = toApiValue(key, raw);
      }
    }

    try {
      setSaving(true);
      const response = await api.patch("/admin/settings", payload);
      const data = response.data?.data || payload;
      const merged = {
        security: { ...DEFAULTS.security, ...(data.security || payload.security) },
        accountRules: { ...DEFAULTS.accountRules, ...(data.accountRules || payload.accountRules) },
        transactionLimits: { ...DEFAULTS.transactionLimits, ...(data.transactionLimits || payload.transactionLimits) },
        approvals: { ...DEFAULTS.approvals, ...(data.approvals || payload.approvals) },
        notifications: { ...DEFAULTS.notifications, ...(data.notifications || payload.notifications) },
      };
      setSettings(merged);
      const displayForm = {};
      Object.entries(merged).forEach(([section, values]) => {
        Object.entries(values).forEach(([key, value]) => {
          displayForm[`${section}.${key}`] = toDisplayValue(key, value);
        });
      });
      setForm(displayForm);
      setSuccess(response.data?.message || "Settings updated successfully.");
    } catch (err) {
      console.error("Failed to update admin settings:", err);
      setError(err.response?.data?.message || "Unable to save settings. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const renderField = (section, key, value) => {
    const isBoolean = key === "emailEnabled" || key === "inAppEnabled";
    if (isBoolean) {
      return (
        <label key={key} className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-4">
          <span>
            <span className="block text-sm font-semibold text-slate-800">{LABELS[key]}</span>
            <span className="mt-1 block text-xs text-slate-500">{value ? "Currently enabled" : "Currently disabled"}</span>
          </span>
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={(event) => handleChange(section, key, event.target.checked)}
            className="h-5 w-5 accent-amber-600"
          />
        </label>
      );
    }

    return (
      <div key={key}>
        <label htmlFor={`${section}-${key}`} className="mb-1.5 block text-sm font-medium text-slate-700">
          {LABELS[key]}
        </label>
        <input
          id={`${section}-${key}`}
          type="number"
          min="0"
          max={LIMITS[key]}
          step={MONEY_FIELDS.has(key) ? "0.01" : "1"}
          inputMode="decimal"
          value={value}
          onChange={(event) => handleChange(section, key, event.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
        />
        {MONEY_FIELDS.has(key) && (
          <p className="mt-1 text-xs text-slate-400">Enter amount in rupees. It will be saved in paise.</p>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-72 items-center justify-center gap-3 text-sm text-slate-500">
        <RefreshCw size={20} className="animate-spin text-amber-600" />
        Loading bank settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Settings size={25} className="text-amber-600" />
            <h1 className="text-2xl font-bold text-slate-900">Bank Settings</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">Manage security, account rules, transaction limits, approvals and notifications.</p>
        </div>
        <button
          type="button"
          onClick={loadSettings}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} /> Reload Settings
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          const values = settings[section.id];
          return (
            <section key={section.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                  <Icon size={21} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-800">{section.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">{section.description}</p>
                </div>
              </div>
              <div className={`grid grid-cols-1 gap-4 ${section.id === "notifications" ? "md:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-3"}`}>
                {Object.entries(values).map(([key]) => renderField(section.id, key, form[`${section.id}.${key}`]))}
              </div>
            </section>
          );
        })}

        <div className="sticky bottom-3 flex flex-col-reverse justify-end gap-3 rounded-xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur sm:flex-row">
          <button
            type="button"
            onClick={loadSettings}
            disabled={saving}
            className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Discard Changes
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? <RefreshCw size={17} className="animate-spin" /> : <Save size={17} />}
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminSettings;
