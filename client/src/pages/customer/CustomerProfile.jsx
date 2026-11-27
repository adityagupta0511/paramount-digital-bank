
import { useEffect, useState } from "react";
import {
  UserRound,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Building2,
  ShieldCheck,
  Pencil,
  Save,
  X,
  RefreshCw,
  Hash,
} from "lucide-react";
import api from "../../services/api";
import DocumentsCard from "../../components/common/DocumentsCard";

const initialAddress = {
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100";

const labelClass = "mb-2 block text-sm font-medium text-slate-700";

function formatDate(value) {
  if (!value) return "Not available";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function ProfileField({ label, value, icon: Icon }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <Icon size={18} className="shrink-0 text-slate-400" />
        <span className="break-all text-sm text-slate-700">
          {value || "Not available"}
        </span>
      </div>
    </div>
  );
}

export default function CustomerProfile() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    phone: "",
    address: initialAddress,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/customers/me");
      const data = response.data?.data;

      setProfile(data);
      setForm({
        phone: data?.phone || "",
        address: {
          ...initialAddress,
          ...(data?.address || {}),
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load your profile."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "phone") {
      setForm((prev) => ({ ...prev, phone: value }));
      return;
    }

    setForm((prev) => ({
      ...prev,
      address: {
        ...prev.address,
        [name]: value,
      },
    }));
  };

  const handleCancel = () => {
    setForm({
      phone: profile?.phone || "",
      address: {
        ...initialAddress,
        ...(profile?.address || {}),
      },
    });

    setEditing(false);
    setError("");
    setSuccess("");
  };

  const handleSave = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await api.patch("/customers/me", {
        phone: form.phone.trim(),
        address: form.address,
      });

      const updatedProfile = response.data?.data;

      setProfile((prev) => ({
        ...prev,
        ...updatedProfile,
      }));

      setForm({
        phone: updatedProfile?.phone || form.phone,
        address: {
          ...initialAddress,
          ...(updatedProfile?.address || form.address),
        },
      });

      setEditing(false);
      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-3 text-amber-600">
          <RefreshCw size={22} className="animate-spin" />
          <span className="font-medium">Loading your profile...</span>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-red-600">{error || "Profile not found."}</p>
        <button
          onClick={loadProfile}
          className="mt-4 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Try Again
        </button>
      </div>
    );
  }

  const branchName =
    typeof profile.branch === "object"
      ? profile.branch?.name
      : profile.branch;

  const customerInitial = profile.fullName?.charAt(0)?.toUpperCase() || "C";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            My Profile
          </h1>
          <p className="mt-1 text-slate-500">
            View and manage your personal information.
          </p>
        </div>

        {!editing && (
          <button
            onClick={() => {
              setEditing(true);
              setError("");
              setSuccess("");
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-3 font-semibold text-white transition hover:bg-amber-700"
          >
            <Pencil size={18} />
            Edit Profile
          </button>
        )}
      </div>

      {/* Messages */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Profile Summary */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-amber-600 to-amber-500 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white text-3xl font-bold text-amber-700 shadow-sm">
              {customerInitial}
            </div>

            <div className="text-white">
              <h2 className="text-2xl font-bold">
                {profile.fullName}
              </h2>
              <p className="mt-1 text-sm text-amber-50">
                Customer ID: {profile.customerNumber || "N/A"}
              </p>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
                <ShieldCheck size={14} />
                {profile.status || "Customer"}
              </span>
            </div>
          </div>
        </div>

        {/* Personal Information */}
        <div className="p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
              <UserRound size={21} />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">
                Personal Information
              </h3>
              <p className="text-sm text-slate-500">
                Your registered customer details
              </p>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <ProfileField
              label="Full Name"
              value={profile.fullName}
              icon={UserRound}
            />
            <ProfileField
              label="Email Address"
              value={profile.email}
              icon={Mail}
            />
            <ProfileField
              label="Customer Number"
              value={profile.customerNumber}
              icon={Hash}
            />
            <ProfileField
              label="Date of Birth"
              value={formatDate(profile.dateOfBirth)}
              icon={Calendar}
            />
            <ProfileField
              label="Branch"
              value={branchName}
              icon={Building2}
            />
            <ProfileField
              label="Account Status"
              value={profile.status}
              icon={ShieldCheck}
            />
          </div>
        </div>
      </div>

      {/* Contact Information */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-slate-800">
              Contact Information
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {editing
                ? "Update your phone number and residential address."
                : "Your registered contact details."}
            </p>
          </div>

          {!editing && (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              Read Only
            </span>
          )}
        </div>

        <div className="space-y-6">
          {/* Phone */}
          <div>
            <label className={labelClass}>Phone Number</label>
            <div className="relative">
              <Phone
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                disabled={!editing || saving}
                maxLength={20}
                className={`${inputClass} pl-11 disabled:cursor-not-allowed disabled:bg-slate-50`}
                placeholder="Enter phone number"
              />
            </div>
          </div>

          {/* Address */}
          <div>
            <div className="mb-4 flex items-center gap-2">
              <MapPin size={19} className="text-amber-600" />
              <h4 className="font-semibold text-slate-800">
                Residential Address
              </h4>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className={labelClass}>Address Line 1</label>
                <input
                  name="line1"
                  value={form.address.line1}
                  onChange={handleChange}
                  disabled={!editing || saving}
                  className={`${inputClass} disabled:bg-slate-50`}
                  placeholder="House number, street, locality"
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>Address Line 2</label>
                <input
                  name="line2"
                  value={form.address.line2}
                  onChange={handleChange}
                  disabled={!editing || saving}
                  className={`${inputClass} disabled:bg-slate-50`}
                  placeholder="Landmark, area (optional)"
                />
              </div>

              <div>
                <label className={labelClass}>City</label>
                <input
                  name="city"
                  value={form.address.city}
                  onChange={handleChange}
                  disabled={!editing || saving}
                  className={`${inputClass} disabled:bg-slate-50`}
                  placeholder="Enter city"
                />
              </div>

              <div>
                <label className={labelClass}>State</label>
                <input
                  name="state"
                  value={form.address.state}
                  onChange={handleChange}
                  disabled={!editing || saving}
                  className={`${inputClass} disabled:bg-slate-50`}
                  placeholder="Enter state"
                />
              </div>

              <div>
                <label className={labelClass}>Postal Code</label>
                <input
                  name="postalCode"
                  value={form.address.postalCode}
                  onChange={handleChange}
                  disabled={!editing || saving}
                  maxLength={12}
                  className={`${inputClass} disabled:bg-slate-50`}
                  placeholder="Enter postal code"
                />
              </div>

              <div>
                <label className={labelClass}>Country</label>
                <input
                  name="country"
                  value={form.address.country}
                  onChange={handleChange}
                  disabled={!editing || saving}
                  className={`${inputClass} disabled:bg-slate-50`}
                  placeholder="Enter country"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Form Actions */}
        {editing && (
          <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-6">
            <button
              type="button"
              onClick={handleCancel}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <X size={18} />
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-3 font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <RefreshCw size={18} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Save Changes
                </>
              )}
            </button>
          </div>
        )}
      </form>

      <div className="mt-6">
        <DocumentsCard />
      </div>
    </div>
  );
}
