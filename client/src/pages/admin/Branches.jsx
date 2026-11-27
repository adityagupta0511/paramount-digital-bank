
import { useEffect, useState } from "react";
import {
  Building2,
  Plus,
  Search,
  RefreshCw,
  Eye,
  Pencil,
  Power,
  X,
  Save,
  LoaderCircle,
  MapPin,
  Phone,
  Mail,
  Users,
  Wallet,
  UserRound,
  AlertCircle,
} from "lucide-react";
import api from "../../services/api";

const initialForm = {
  name: "",
  code: "",
  address: {
    line1: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
  },
  phone: "",
  email: "",
  manager: "",
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100";

const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

const StatusBadge = ({ status }) => (
  <span
    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
      status === "active"
        ? "bg-green-50 text-green-700"
        : "bg-red-50 text-red-600"
    }`}
  >
    {status === "active" ? "Active" : "Inactive"}
  </span>
);

const SectionTitle = ({ children }) => (
  <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-500">
    {children}
  </h3>
);

const Branches = () => {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
  });

  const [showForm, setShowForm] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [selectedBranch, setSelectedBranch] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [employees, setEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [employeeError, setEmployeeError] = useState("");

  const fetchBranches = async (filters = {}) => {
    try {
      setError("");
      setLoading(true);

      const response = await api.get("/branches", {
        params: {
          page: filters.page ?? page,
          limit: 10,
          search: (filters.search ?? search) || undefined,
          status: (filters.status ?? status) || undefined,
        },
      });

      const result = response.data;

      setBranches(Array.isArray(result.data) ? result.data : []);
      setMeta(
        result.meta || {
          page: 1,
          total: 0,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load branches."
      );
      setBranches([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      setEmployeesLoading(true);
      setEmployeeError("");

      const response = await api.get("/employees", {
        params: {
          status: "active",
          page: 1,
          limit: 100,
        },
      });

      setEmployees(
        Array.isArray(response.data.data) ? response.data.data : []
      );
    } catch (err) {
      setEmployeeError(
        err.response?.data?.message || "Unable to load employees."
      );
      setEmployees([]);
    } finally {
      setEmployeesLoading(false);
    }
  };

  useEffect(() => {
    fetchBranches();
  }, [page, search, status]);

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchBranches();
  };

  const openCreateForm = () => {
    setEditingBranch(null);
    setForm(initialForm);
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (branch) => {
    setEditingBranch(branch);

    setForm({
      name: branch.name || "",
      code: branch.code || "",
      address: {
        line1: branch.address?.line1 || "",
        city: branch.address?.city || "",
        state: branch.address?.state || "",
        postalCode: branch.address?.postalCode || "",
        country: branch.address?.country || "India",
      },
      phone: branch.phone || "",
      email: branch.email || "",
      manager: branch.manager?._id || branch.manager || "",
    });

    setFormError("");
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;
    setShowForm(false);
    setEditingBranch(null);
    setForm(initialForm);
    setFormError("");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name.startsWith("address.")) {
      const field = name.split(".")[1];

      setForm((prev) => ({
        ...prev,
        address: {
          ...prev.address,
          [field]: value,
        },
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSuccessMessage("");

    try {
      setSaving(true);

      const payload = {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        address: Object.fromEntries(
          Object.entries(form.address).filter(
            ([, value]) => value.trim() !== ""
          )
        ),
        phone: form.phone.trim(),
        email: form.email.trim(),
      };

      if (form.manager.trim()) {
        payload.manager = form.manager.trim();
      }

      if (editingBranch) {
        await api.patch(`/branches/${editingBranch._id}`, payload);
        setSuccessMessage("Branch updated successfully.");
      } else {
        await api.post("/branches", payload);
        setSuccessMessage("Branch created successfully.");
      }

      setShowForm(false);
      setEditingBranch(null);
      setForm(initialForm);
      setFormError("");
      setPage(1);
      setSearch("");
      setSearchInput("");
      setStatus("");
      await fetchBranches({
        page: 1,
        search: "",
        status: "",
      });
    } catch (err) {
      setFormError(
        err.response?.data?.message || "Unable to save branch."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (branch) => {
    const nextStatus =
      branch.status === "active" ? "inactive" : "active";

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus === "active" ? "activate" : "deactivate"
      } ${branch.name}?`
    );

    if (!confirmed) return;

    try {
      await api.patch(`/branches/${branch._id}/status`, {
        status: nextStatus,
      });

      setSuccessMessage(
        `Branch ${nextStatus === "active" ? "activated" : "deactivated"} successfully.`
      );

      await fetchBranches();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update branch status."
      );
    }
  };

  const handleViewBranch = async (branch) => {
    try {
      const response = await api.get(`/branches/${branch._id}`);
      setSelectedBranch(response.data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load branch details."
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="text-amber-600" size={25} />
            <h1 className="text-2xl font-bold text-slate-800">
              Branch Management
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Create, manage and monitor your bank branches.
          </p>
        </div>

        <div className="flex gap-2">
          <button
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
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-amber-700"
          >
            <Plus size={18} />
            Add Branch
          </button>
        </div>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {successMessage}
          <button onClick={() => setSuccessMessage("")}>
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Branches</p>
              <h2 className="mt-2 text-2xl font-bold text-slate-800">
                {meta.total ?? branches.length}
              </h2>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
              <Building2 size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Active Branches</p>
              <h2 className="mt-2 text-2xl font-bold text-green-600">
                {branches.filter((b) => b.status === "active").length}
              </h2>
            </div>
            <div className="rounded-xl bg-green-50 p-3 text-green-600">
              <Building2 size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Inactive Branches</p>
              <h2 className="mt-2 text-2xl font-bold text-red-600">
                {branches.filter((b) => b.status === "inactive").length}
              </h2>
            </div>
            <div className="rounded-xl bg-red-50 p-3 text-red-600">
              <Building2 size={23} />
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <form
          onSubmit={handleSearch}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by branch name or code..."
              className={`${inputClass} pl-10`}
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className={`${inputClass} sm:w-48`}
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Search
          </button>
        </form>
      </div>

      {/* Branch Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-bold text-slate-800">All Branches</h2>
          <span className="text-xs text-slate-500">
            {meta.total ?? branches.length} records
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <LoaderCircle size={24} className="mr-2 animate-spin" />
            Loading branches...
          </div>
        ) : branches.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Building2
              size={42}
              className="mx-auto mb-3 text-slate-300"
            />
            <h3 className="font-semibold text-slate-700">
              No branches found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Create your first branch using the Add Branch button.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Branch</th>
                    <th className="px-5 py-4">Contact</th>
                    <th className="px-5 py-4">Manager</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {branches.map((branch) => (
                    <tr
                      key={branch._id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                            <Building2 size={20} />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800">
                              {branch.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              Code: {branch.code}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm text-slate-700">
                          {branch.phone || "—"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {branch.email || "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {branch.manager?.fullName || "Not assigned"}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={branch.status} />
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <button
                            title="View details"
                            onClick={() => handleViewBranch(branch)}
                            className="rounded-lg p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                          >
                            <Eye size={17} />
                          </button>

                          <button
                            title="Edit branch"
                            onClick={() => openEditForm(branch)}
                            className="rounded-lg p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            title={
                              branch.status === "active"
                                ? "Deactivate branch"
                                : "Activate branch"
                            }
                            onClick={() => handleStatusChange(branch)}
                            className={`rounded-lg p-2 ${
                              branch.status === "active"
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

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
              <p className="text-sm text-slate-500">
                Page {meta.page || page} of {meta.totalPages || 1}
              </p>

              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  disabled={page >= (meta.totalPages || 1)}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Branch Modal */}
      {showForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  {editingBranch ? "Edit Branch" : "Add New Branch"}
                </h2>
                <p className="text-xs text-slate-500">
                  Enter branch information below.
                </p>
              </div>
              <button
                onClick={closeForm}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 p-6">
              {formError && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <section>
                <SectionTitle>Basic Information</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Branch Name *</label>
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      required
                      minLength={2}
                      maxLength={80}
                      placeholder="e.g. Lucknow Main Branch"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Branch Code *</label>
                    <input
                      name="code"
                      value={form.code}
                      onChange={handleChange}
                      required
                      minLength={2}
                      maxLength={10}
                      pattern="[A-Za-z0-9-]{2,10}"
                      placeholder="e.g. PB001"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Phone Number</label>
                    <input
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="+91 9876543210"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Email Address</label>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="branch@paramountbank.com"
                      className={inputClass}
                    />
                  </div>
                </div>
              </section>

              <section>
                <SectionTitle>Branch Address</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Address Line 1</label>
                    <input
                      name="address.line1"
                      value={form.address.line1}
                      onChange={handleChange}
                      placeholder="Street, building, area"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>City</label>
                    <input
                      name="address.city"
                      value={form.address.city}
                      onChange={handleChange}
                      placeholder="City"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>State</label>
                    <input
                      name="address.state"
                      value={form.address.state}
                      onChange={handleChange}
                      placeholder="State"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Postal Code</label>
                    <input
                      name="address.postalCode"
                      value={form.address.postalCode}
                      onChange={handleChange}
                      placeholder="Postal code"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Country</label>
                    <input
                      name="address.country"
                      value={form.address.country}
                      onChange={handleChange}
                      placeholder="Country"
                      className={inputClass}
                    />
                  </div>
                </div>
              </section>

              <section>
                <SectionTitle>Branch Manager</SectionTitle>
                <div>
                  <label className={labelClass}>
                    Select Branch Manager (Optional)
                  </label>

                  <select
                    name="manager"
                    value={form.manager}
                    onChange={handleChange}
                    className={inputClass}
                    disabled={employeesLoading}
                  >
                    <option value="">
                      {employeesLoading
                        ? "Loading employees..."
                        : "No Manager Assigned"}
                    </option>

                    {editingBranch?.manager?._id &&
                      !employees.some(
                        (employee) =>
                          employee._id === editingBranch.manager._id
                      ) && (
                        <option value={editingBranch.manager._id}>
                          {editingBranch.manager.fullName || "Current manager"} (currently assigned)
                        </option>
                      )}

                    {employees.map((employee) => (
                      <option key={employee._id} value={employee._id}>
                        {employee.fullName} ({employee.employeeCode})
                      </option>
                    ))}
                  </select>

                  {employeeError && (
                    <p className="mt-2 text-sm text-red-600">
                      {employeeError}
                    </p>
                  )}

                  {!employeesLoading &&
                    !employeeError &&
                    employees.length === 0 && (
                      <p className="mt-2 text-xs text-slate-500">
                        No active employees available.
                      </p>
                    )}

                  <p className="mt-1.5 text-xs text-slate-500">
                    Select an active employee as the branch manager. Leave blank if no manager is assigned.
                  </p>
                </div>
              </section>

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
                    : editingBranch
                      ? "Update Branch"
                      : "Create Branch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Branch Details Modal */}
      {selectedBranch && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Branch Details
                </h2>
                <p className="text-xs text-slate-500">
                  Complete branch information
                </p>
              </div>
              <button
                onClick={() => setSelectedBranch(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="flex items-center gap-4">
                <div className="rounded-xl bg-amber-50 p-4 text-amber-600">
                  <Building2 size={30} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800">
                    {selectedBranch.name}
                  </h3>
                  <p className="text-sm text-slate-500">
                    {selectedBranch.code}
                  </p>
                  <div className="mt-2">
                    <StatusBadge status={selectedBranch.status} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-slate-50 p-4">
                  <Users className="mb-2 text-amber-600" size={20} />
                  <p className="text-xs text-slate-500">Employees</p>
                  <p className="text-xl font-bold text-slate-800">
                    {selectedBranch.counts?.employees ?? 0}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-4">
                  <UserRound className="mb-2 text-amber-600" size={20} />
                  <p className="text-xs text-slate-500">Customers</p>
                  <p className="text-xl font-bold text-slate-800">
                    {selectedBranch.counts?.customers ?? 0}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-4 sm:col-span-2">
                  <Wallet className="mb-2 text-amber-600" size={20} />
                  <p className="text-xs text-slate-500">Accounts</p>
                  <p className="text-xl font-bold text-slate-800">
                    {selectedBranch.counts?.accounts ?? 0}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <MapPin size={19} className="mt-0.5 text-slate-400" />
                  <div>
                    <p className="text-xs text-slate-500">Address</p>
                    <p className="text-sm text-slate-700">
                      {[
                        selectedBranch.address?.line1,
                        selectedBranch.address?.city,
                        selectedBranch.address?.state,
                        selectedBranch.address?.postalCode,
                        selectedBranch.address?.country,
                      ]
                        .filter(Boolean)
                        .join(", ") || "Address not provided"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Phone size={18} className="text-slate-400" />
                  <p className="text-sm text-slate-700">
                    {selectedBranch.phone || "Phone not provided"}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <Mail size={18} className="text-slate-400" />
                  <p className="text-sm text-slate-700">
                    {selectedBranch.email || "Email not provided"}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <UserRound size={18} className="text-slate-400" />
                  <p className="text-sm text-slate-700">
                    Manager:{" "}
                    {selectedBranch.manager?.fullName || "Not assigned"}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedBranch(null)}
                className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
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

export default Branches;
