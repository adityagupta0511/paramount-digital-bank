import { useCallback, useEffect, useState } from "react";
import {
  Users,
  Plus,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Power,
  X,
  Save,
  LoaderCircle,
  UserCog,
  Building2,
  Mail,
  Phone,
  BriefcaseBusiness,
  AlertCircle,
  ShieldCheck,
  KeyRound,
  Check,
} from "lucide-react";
import api from "../../services/api";

const initialForm = {
  fullName: "",
  email: "",
  username: "",
  password: "",
  phone: "",
  dateOfBirth: "",
  designation: "",
  branch: "",
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-100 disabled:cursor-not-allowed disabled:bg-slate-50";

const labelClass = "mb-2 block text-sm font-medium text-slate-700";

const EMPLOYEE_PERMISSIONS = [
  { value: "manage_assigned_customers", label: "Manage Assigned Customers", description: "View and manage customers assigned to this employee." },
  { value: "create_accounts", label: "Create Accounts", description: "Create bank accounts for eligible customers." },
  { value: "process_deposits", label: "Process Deposits", description: "Process customer deposit requests." },
  { value: "process_withdrawals", label: "Process Withdrawals", description: "Process customer withdrawal requests." },
  { value: "view_assigned_transactions", label: "View Assigned Transactions", description: "View transactions related to assigned customers." },
  { value: "view_customer_documents", label: "View Customer Documents", description: "Access customer verification documents." },
];

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message ||
  error.response?.data?.errors?.[0]?.msg ||
  fallback;

function StatusBadge({ status }) {
  const active = status === "active";
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "bg-red-50 text-red-700"
      }`}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function SectionTitle({ children }) {
  return (
    <div className="mb-4 border-b border-slate-100 pb-3">
      <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
        {children}
      </h3>
    </div>
  );
}

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [branchesLoading, setBranchesLoading] = useState(false);
  const [error, setError] = useState("");
  const [branchError, setBranchError] = useState("");
  const [success, setSuccess] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [showForm, setShowForm] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [viewingEmployee, setViewingEmployee] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [permissionsSaving, setPermissionsSaving] = useState(false);
  const [permissionsError, setPermissionsError] = useState("");
  const [permissionsSuccess, setPermissionsSuccess] = useState("");

  const [resettingEmployee, setResettingEmployee] = useState(null);
  const [resetPassword, setResetPassword] = useState("");
  const [confirmResetPassword, setConfirmResetPassword] = useState("");
  const [resetPasswordError, setResetPasswordError] = useState("");
  const [resetPasswordSaving, setResetPasswordSaving] = useState(false);

  const fetchEmployees = useCallback(async (overrides = {}) => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/employees", {
        params: {
          page: overrides.page ?? page,
          limit: 10,
          search: (overrides.search ?? search) || undefined,
          status: (overrides.status ?? status) || undefined,
        },
      });

      const result = response.data;
      setEmployees(Array.isArray(result.data) ? result.data : []);
      setMeta(
        result.meta || {
          page: 1,
          limit: 10,
          total: Array.isArray(result.data) ? result.data.length : 0,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load employees."));
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  const fetchBranches = useCallback(async () => {
    try {
      setBranchesLoading(true);
      setBranchError("");
      const response = await api.get("/branches", {
        params: { status: "active", page: 1, limit: 100 },
      });
      setBranches(Array.isArray(response.data.data) ? response.data.data : []);
    } catch (err) {
      setBranchError(getErrorMessage(err, "Unable to load branches."));
      setBranches([]);
    } finally {
      setBranchesLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  useEffect(() => {
    fetchBranches();
  }, [fetchBranches]);

  const openEmployeeDetails = (employee) => {
    setViewingEmployee(employee);
    setSelectedPermissions(
      Array.isArray(employee.permissions) ? employee.permissions : []
    );
    setPermissionsError("");
    setPermissionsSuccess("");
  };

  const handlePermissionChange = (permission, checked) => {
    setSelectedPermissions((current) =>
      checked
        ? [...new Set([...current, permission])]
        : current.filter((item) => item !== permission)
    );
  };

  const handleSavePermissions = async () => {
    if (!viewingEmployee) return;
    try {
      setPermissionsSaving(true);
      setPermissionsError("");
      setPermissionsSuccess("");
      await api.put(`/employees/${viewingEmployee._id}/permissions`, {
        permissions: selectedPermissions,
      });
      setViewingEmployee((current) =>
        current ? { ...current, permissions: selectedPermissions } : current
      );
      setEmployees((current) =>
        current.map((employee) =>
          employee._id === viewingEmployee._id
            ? { ...employee, permissions: selectedPermissions }
            : employee
        )
      );
      setPermissionsSuccess("Employee permissions updated successfully.");
    } catch (err) {
      setPermissionsError(
        getErrorMessage(err, "Unable to update employee permissions.")
      );
    } finally {
      setPermissionsSaving(false);
    }
  };

  const openResetPassword = (employee) => {
    // Close the employee details dialog before opening the reset dialog.
    setViewingEmployee(null);
    setResettingEmployee(employee);
    setResetPassword("");
    setConfirmResetPassword("");
    setResetPasswordError("");
  };

  const closeResetPassword = () => {
    if (resetPasswordSaving) return;
    setResettingEmployee(null);
    setResetPassword("");
    setConfirmResetPassword("");
    setResetPasswordError("");
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    if (!resettingEmployee) return;

    if (resetPassword !== confirmResetPassword) {
      setResetPasswordError("Passwords do not match.");
      return;
    }

    const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/;
    if (!passwordPattern.test(resetPassword)) {
      setResetPasswordError(
        "Password must contain uppercase, lowercase, number and symbol. Length must be 8-64 characters."
      );
      return;
    }

    try {
      setResetPasswordSaving(true);
      setResetPasswordError("");
      await api.post(`/employees/${resettingEmployee._id}/reset-password`, {
        newPassword: resetPassword,
      });
      setSuccess(`Password reset successfully for ${resettingEmployee.fullName}.`);
      setResettingEmployee(null);
      setResetPassword("");
      setConfirmResetPassword("");
    } catch (err) {
      setResetPasswordError(
        getErrorMessage(err, "Unable to reset employee password.")
      );
    } finally {
      setResetPasswordSaving(false);
    }
  };

  const openCreateForm = () => {
    setEditingEmployee(null);
    setForm(initialForm);
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (employee) => {
    setEditingEmployee(employee);
    setForm({
      fullName: employee.fullName || "",
      email: employee.email || "",
      username: employee.username || "",
      password: "",
      phone: employee.phone || "",
      dateOfBirth: employee.dateOfBirth
        ? new Date(employee.dateOfBirth).toISOString().slice(0, 10)
        : "",
      designation: employee.designation || "",
      branch: employee.branch?._id || employee.branch || "",
    });
    setFormError("");
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;
    setShowForm(false);
    setEditingEmployee(null);
    setForm(initialForm);
    setFormError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleStatusFilter = (value) => {
    setPage(1);
    setStatus(value);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    setSuccess("");

    const payload = {
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || undefined,
      dateOfBirth: form.dateOfBirth || undefined,
      designation: form.designation.trim() || undefined,
      username: form.username.trim() || undefined,
    };

    if (!editingEmployee) {
      payload.password = form.password;
      if (form.branch) payload.branch = form.branch;
    }

    try {
      if (editingEmployee) {
        await api.patch(`/employees/${editingEmployee._id}`, payload);

        const oldBranchId =
          editingEmployee.branch?._id || editingEmployee.branch || "";
        if (form.branch !== oldBranchId) {
          if (form.branch) {
            await api.patch(`/employees/${editingEmployee._id}/branch`, {
              branch: form.branch,
            });
          } else {
            throw new Error(
              "Branch cannot be unassigned here. Select an active branch or keep the current branch."
            );
          }
        }
        setSuccess("Employee details updated successfully.");
      } else {
        await api.post("/employees", payload);
        setSuccess("Employee created successfully.");
      }

      setShowForm(false);
      setEditingEmployee(null);
      setForm(initialForm);
      setPage(1);
      await fetchEmployees({ page: 1 });
    } catch (err) {
      setFormError(
        getErrorMessage(err, err.message || "Unable to save employee.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (employee) => {
    const nextStatus = employee.status === "active" ? "inactive" : "active";
    const confirmed = window.confirm(
      `Are you sure you want to ${nextStatus === "active" ? "activate" : "deactivate"} ${employee.fullName}?`
    );
    if (!confirmed) return;

    try {
      setStatusUpdatingId(employee._id);
      setError("");
      await api.patch(`/employees/${employee._id}/status`, {
        status: nextStatus,
      });
      setSuccess(`Employee ${nextStatus} successfully.`);
      await fetchEmployees();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to update employee status."));
    } finally {
      setStatusUpdatingId("");
    }
  };

  const totalEmployees = meta.total ?? employees.length;
  const activeEmployees = employees.filter(
    (employee) => employee.status === "active"
  ).length;
  const inactiveEmployees = employees.filter(
    (employee) => employee.status === "inactive"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <UserCog className="text-amber-600" size={30} />
            <h1 className="text-2xl font-bold text-slate-900">
              Employee Management
            </h1>
          </div>
          <p className="mt-2 text-sm text-slate-500">
            Create, manage and monitor your bank employees.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => {
              fetchEmployees();
              fetchBranches();
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <RefreshCw size={17} /> Refresh
          </button>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-amber-700"
          >
            <Plus size={18} /> Add Employee
          </button>
        </div>
      </div>

      {success && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{success}</span>
          <button onClick={() => setSuccess("")} type="button" aria-label="Dismiss">
            <X size={17} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Total Employees</p>
            <span className="rounded-xl bg-amber-50 p-3 text-amber-600">
              <Users size={23} />
            </span>
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{totalEmployees}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Active on This Page</p>
            <span className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <UserCog size={23} />
            </span>
          </div>
          <p className="mt-2 text-3xl font-bold text-emerald-600">{activeEmployees}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Inactive on This Page</p>
            <span className="rounded-xl bg-red-50 p-3 text-red-600">
              <UserCog size={23} />
            </span>
          </div>
          <p className="mt-2 text-3xl font-bold text-red-600">{inactiveEmployees}</p>
        </div>
      </div>

      <form
        onSubmit={handleSearch}
        className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row"
      >
        <div className="relative flex-1">
          <Search
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by name, email or employee code..."
            className={`${inputClass} pl-11`}
          />
        </div>
        <select
          value={status}
          onChange={(event) => handleStatusFilter(event.target.value)}
          className={`${inputClass} lg:w-56`}
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-7 py-3 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Search
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <h2 className="font-bold text-slate-900">All Employees</h2>
          <span className="text-sm text-slate-500">
            {meta.total ?? employees.length} records
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
            <LoaderCircle className="animate-spin" size={22} />
            Loading employees...
          </div>
        ) : employees.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <Users size={48} className="text-slate-300" />
            <h3 className="mt-4 font-semibold text-slate-700">
              No employees found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Add your first employee or change the search/filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-4">Employee</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4">Branch</th>
                  <th className="px-6 py-4">Designation</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((employee) => (
                  <tr key={employee._id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800">
                        {employee.fullName}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        Code: {employee.employeeCode || "—"}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-slate-700">
                        <Mail size={14} className="text-slate-400" />
                        {employee.email || "—"}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                        <Phone size={13} />
                        {employee.phone || "—"}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {employee.branch?.name || "Not assigned"}
                      {employee.branch?.code && (
                        <div className="mt-1 text-xs text-slate-400">
                          {employee.branch.code}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {employee.designation || "—"}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={employee.status} />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          type="button"
                          title="View employee"
                          onClick={() => openEmployeeDetails(employee)}
                          className="text-slate-500 hover:text-amber-600"
                        >
                          <Eye size={19} />
                        </button>
                        <button
                          type="button"
                          title="Edit employee"
                          onClick={() => openEditForm(employee)}
                          className="text-slate-500 hover:text-amber-600"
                        >
                          <Pencil size={18} />
                        </button>
                        <button
                          type="button"
                          title={employee.status === "active" ? "Deactivate" : "Activate"}
                          disabled={statusUpdatingId === employee._id}
                          onClick={() => handleToggleStatus(employee)}
                          className={
                            employee.status === "active"
                              ? "text-red-500 hover:text-red-700 disabled:opacity-50"
                              : "text-emerald-600 hover:text-emerald-700 disabled:opacity-50"
                          }
                        >
                          {statusUpdatingId === employee._id ? (
                            <LoaderCircle size={18} className="animate-spin" />
                          ) : (
                            <Power size={18} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-6 py-4 sm:flex-row">
          <p className="text-sm text-slate-500">
            Page {meta.page || page} of {Math.max(meta.totalPages || 1, 1)}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} /> Previous
            </button>
            <button
              type="button"
              disabled={page >= (meta.totalPages || 1) || loading}
              onClick={() => setPage((current) => current + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 sm:p-6">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingEmployee ? "Edit Employee" : "Add New Employee"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {editingEmployee
                    ? "Update employee information."
                    : "Enter employee information to create an account."}
                </p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto">
              <div className="space-y-7 p-6">
                {formError && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    {formError}
                  </div>
                )}

                <section>
                  <SectionTitle>Personal Information</SectionTitle>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Full Name *</label>
                      <input
                        name="fullName"
                        value={form.fullName}
                        onChange={handleChange}
                        required
                        minLength={2}
                        maxLength={120}
                        placeholder="Enter employee full name"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Email Address *</label>
                      <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        required
                        placeholder="employee@example.com"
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
                      <label className={labelClass}>Date of Birth</label>
                      <input
                        type="date"
                        name="dateOfBirth"
                        value={form.dateOfBirth}
                        onChange={handleChange}
                        max={new Date(
                          new Date().setFullYear(new Date().getFullYear() - 18)
                        )
                          .toISOString()
                          .slice(0, 10)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Designation</label>
                      <input
                        name="designation"
                        value={form.designation}
                        onChange={handleChange}
                        maxLength={80}
                        placeholder="e.g. Branch Officer"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Username (Optional)</label>
                      <input
                        name="username"
                        value={form.username}
                        onChange={handleChange}
                        minLength={3}
                        maxLength={30}
                        placeholder="e.g. employee01"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </section>

                {!editingEmployee && (
                  <section>
                    <SectionTitle>Login Credentials</SectionTitle>
                    <div>
                      <label className={labelClass}>Temporary Password *</label>
                      <input
                        type="password"
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        required
                        minLength={8}
                        maxLength={64}
                        placeholder="Use uppercase, lowercase, number and symbol"
                        className={inputClass}
                      />
                      <p className="mt-2 text-xs text-slate-500">
                        Must contain uppercase, lowercase, a number and a symbol. The employee must change it after first login.
                      </p>
                    </div>
                  </section>
                )}

                <section>
                  <SectionTitle>Branch Assignment</SectionTitle>
                  <div>
                    <label className={labelClass}>Select Branch (Optional)</label>
                    <select
                      name="branch"
                      value={form.branch}
                      onChange={handleChange}
                      disabled={branchesLoading}
                      className={inputClass}
                    >
                      <option value="">
                        {branchesLoading
                          ? "Loading branches..."
                          : "No Branch Assigned"}
                      </option>
                      {branches.map((branch) => (
                        <option key={branch._id} value={branch._id}>
                          {branch.name} ({branch.code})
                        </option>
                      ))}
                    </select>
                    {branchError && (
                      <p className="mt-2 text-sm text-red-600">{branchError}</p>
                    )}
                    {!branchesLoading &&
                      !branchError &&
                      branches.length === 0 && (
                        <p className="mt-2 text-xs text-slate-500">
                          No active branches available. You can create a branch first.
                        </p>
                      )}
                    {editingEmployee && (
                      <p className="mt-2 text-xs text-slate-500">
                        Changing the branch uses the separate branch-assignment API.
                      </p>
                    )}
                  </div>
                </section>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || branchesLoading}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <LoaderCircle size={18} className="animate-spin" />
                  ) : (
                    <Save size={18} />
                  )}
                  {saving
                    ? "Saving..."
                    : editingEmployee
                      ? "Update Employee"
                      : "Create Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingEmployee && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 p-3 sm:p-6">
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Employee Details
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Employee profile information
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingEmployee(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={22} />
              </button>
            </div>
            <div className="overflow-y-auto p-6">
              <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Full Name</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {viewingEmployee.fullName || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Employee Code</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {viewingEmployee.employeeCode || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Email</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {viewingEmployee.email || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Phone</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {viewingEmployee.phone || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Designation</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {viewingEmployee.designation || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Date of Birth</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {formatDate(viewingEmployee.dateOfBirth)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Branch</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {viewingEmployee.branch?.name || "Not assigned"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <div className="mt-1">
                  <StatusBadge status={viewingEmployee.status} />
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500">Joined On</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {formatDate(viewingEmployee.createdAt)}
                </p>
              </div>
              </div>

              <section className="mt-8 border-t border-slate-100 pt-6">
                <div className="mb-4 flex items-center gap-2">
                  <ShieldCheck size={21} className="text-amber-600" />
                  <div>
                    <h3 className="font-bold text-slate-900">Employee Permissions</h3>
                    <p className="mt-1 text-xs text-slate-500">Select the operations this employee is allowed to perform.</p>
                  </div>
                </div>

                {permissionsError && (
                  <div className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {permissionsError}
                  </div>
                )}
                {permissionsSuccess && (
                  <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                    {permissionsSuccess}
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  {EMPLOYEE_PERMISSIONS.map((permission) => (
                    <label
                      key={permission.value}
                      className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-amber-300 hover:bg-amber-50/40"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPermissions.includes(permission.value)}
                        onChange={(event) =>
                          handlePermissionChange(permission.value, event.target.checked)
                        }
                        disabled={permissionsSaving || viewingEmployee.status !== "active"}
                        className="mt-1 h-4 w-4 accent-amber-600"
                      />
                      <span>
                        <span className="block text-sm font-semibold text-slate-800">{permission.label}</span>
                        <span className="mt-1 block text-xs leading-5 text-slate-500">{permission.description}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {viewingEmployee.status !== "active" && (
                  <p className="mt-3 text-xs text-amber-700">Activate this employee before changing permissions.</p>
                )}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">{selectedPermissions.length} of {EMPLOYEE_PERMISSIONS.length} permissions selected</p>
                  <button
                    type="button"
                    onClick={handleSavePermissions}
                    disabled={permissionsSaving || viewingEmployee.status !== "active"}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {permissionsSaving ? <LoaderCircle size={17} className="animate-spin" /> : <Check size={17} />}
                    {permissionsSaving ? "Saving..." : "Save Permissions"}
                  </button>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    onClick={() => openResetPassword(viewingEmployee)}
                    className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-700 hover:bg-amber-100"
                  >
                    <KeyRound size={17} />
                    Reset Employee Password
                  </button>
                  <p className="mt-2 text-xs text-slate-500">
                    Set a new temporary password for this employee. They must change it after login.
                  </p>
                </div>
              </section>
            </div>
            <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-6 py-4">
              <button
                type="button"
                onClick={() => setViewingEmployee(null)}
                className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {resettingEmployee && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/60 p-3 sm:p-6">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Reset Employee Password</h2>
                <p className="mt-1 text-sm text-slate-500">Employee: {resettingEmployee.fullName}</p>
              </div>
              <button
                type="button"
                onClick={closeResetPassword}
                disabled={resetPasswordSaving}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                aria-label="Close reset password dialog"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleResetPassword}>
              <div className="space-y-5 p-6">
                {resetPasswordError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {resetPasswordError}
                  </div>
                )}

                <div>
                  <label className={labelClass}>New Temporary Password *</label>
                  <input
                    type="password"
                    value={resetPassword}
                    onChange={(event) => setResetPassword(event.target.value)}
                    required
                    minLength={8}
                    maxLength={64}
                    autoComplete="new-password"
                    placeholder="Enter new temporary password"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Confirm New Password *</label>
                  <input
                    type="password"
                    value={confirmResetPassword}
                    onChange={(event) => setConfirmResetPassword(event.target.value)}
                    required
                    minLength={8}
                    maxLength={64}
                    autoComplete="new-password"
                    placeholder="Confirm new password"
                    className={inputClass}
                  />
                </div>

                <div className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                  Use 8-64 characters with uppercase, lowercase, a number and a special character. The employee must change this password after the next login.
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
                <button
                  type="button"
                  onClick={closeResetPassword}
                  disabled={resetPasswordSaving}
                  className="rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetPasswordSaving}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {resetPasswordSaving ? (
                    <LoaderCircle size={18} className="animate-spin" />
                  ) : (
                    <KeyRound size={18} />
                  )}
                  {resetPasswordSaving ? "Resetting..." : "Reset Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
