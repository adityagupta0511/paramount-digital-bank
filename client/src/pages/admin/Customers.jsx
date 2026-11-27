import { useEffect, useState } from "react";

import {
  Users,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Eye,
  Mail,
  Phone,
  AlertCircle,
  Plus,
  X,
  Save,
  LoaderCircle,
  UserPlus,
  MapPin,
  Building2,
} from "lucide-react";

import api from "../../services/api";

const initialForm = {
  fullName: "",
  email: "",
  username: "",
  password: "",
  phone: "",
  dateOfBirth: "",
  address: {
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
  },
  branch: "",
  assignedEmployee: "",
};

const inputClass =
  "w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100";

const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

const StatusBadge = ({ status }) => {
  const styles = {
    active: "bg-green-50 text-green-700",
    inactive: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status || "Unknown"}
    </span>
  );
};

const SectionHeading = ({ icon: Icon, title, description }) => (
  <div className="mb-4 flex items-center gap-3 border-b border-slate-100 pb-3">
    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
      <Icon size={19} />
    </div>

    <div>
      <h3 className="font-semibold text-slate-800">{title}</h3>
      <p className="text-xs text-slate-500">{description}</p>
    </div>
  </div>
);

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  // Add Customer Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Branch and Employee Dropdowns
  const [branches, setBranches] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [branchLoading, setBranchLoading] = useState(false);
  const [employeeLoading, setEmployeeLoading] = useState(false);

  const [formData, setFormData] = useState(initialForm);

  // Fetch Customers
  const fetchCustomers = async (filters = {}) => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/customers", {
        params: {
          page: filters.page ?? page,
          limit: 10,
          search: (filters.search ?? search) || undefined,
          status: (filters.status ?? status) || undefined,
        },
      });

      const result = response.data;

      setCustomers(Array.isArray(result?.data) ? result.data : []);

      setMeta(
        result?.meta || {
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 1,
        },
      );
    } catch (err) {
      console.error("Customers Error:", err);

      setError(err.response?.data?.message || "Unable to load customers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [page, search, status]);

  // Search
  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  // Status Filter
  const handleStatusChange = (e) => {
    setPage(1);
    setStatus(e.target.value);
  };

  // Fetch Active Branches
  const fetchBranches = async () => {
    try {
      setBranchLoading(true);
      setFormError("");

      const response = await api.get("/branches", {
        params: {
          status: "active",
          page: 1,
          limit: 100,
        },
      });

      setBranches(Array.isArray(response.data?.data) ? response.data.data : []);
    } catch (err) {
      console.error("Branch Error:", err);

      setFormError(err.response?.data?.message || "Unable to load branches.");
    } finally {
      setBranchLoading(false);
    }
  };

  // Fetch Employees of Selected Branch
  const fetchEmployees = async (branchId) => {
    if (!branchId) {
      setEmployees([]);
      return;
    }

    try {
      setEmployeeLoading(true);
      setFormError("");

      const response = await api.get(`/branches/${branchId}/employees`, {
        params: {
          page: 1,
          limit: 100,
        },
      });

      const employeeList = Array.isArray(response.data?.data)
        ? response.data.data
        : [];

      setEmployees(
        employeeList.filter((employee) => employee.status === "active"),
      );
    } catch (err) {
      console.error("Employee Error:", err);

      setFormError(err.response?.data?.message || "Unable to load employees.");
    } finally {
      setEmployeeLoading(false);
    }
  };

  // Open Add Customer Modal
  const openAddModal = () => {
    setFormData(initialForm);
    setEmployees([]);
    setBranches([]);
    setFormError("");
    setShowAddModal(true);

    fetchBranches();
  };

  // Close Modal
  const closeAddModal = () => {
    if (saving) return;

    setShowAddModal(false);
    setFormData(initialForm);
    setEmployees([]);
    setFormError("");
  };

  // Handle Form Changes
  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setFormError("");

    if (name.startsWith("address.")) {
      const field = name.split(".")[1];

      setFormData((prev) => ({
        ...prev,
        address: {
          ...prev.address,
          [field]: value,
        },
      }));

      return;
    }

    if (name === "branch") {
      setFormData((prev) => ({
        ...prev,
        branch: value,
        assignedEmployee: "",
      }));

      setEmployees([]);

      if (value) {
        fetchEmployees(value);
      }

      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Register Customer
  const handleAddCustomer = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setFormError("");
      setSuccessMessage("");

      const payload = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        phone: formData.phone.trim(),
        dateOfBirth: formData.dateOfBirth,
        branch: formData.branch,
        address: Object.fromEntries(
          Object.entries(formData.address).filter(
            ([, value]) => value.trim() !== "",
          ),
        ),
      };

      if (formData.username.trim()) {
        payload.username = formData.username.trim();
      }

      if (formData.assignedEmployee) {
        payload.assignedEmployee = formData.assignedEmployee;
      }

      if (Object.keys(payload.address).length === 0) {
        delete payload.address;
      }

      await api.post("/customers", payload);

      setShowAddModal(false);
      setFormData(initialForm);
      setEmployees([]);

      setSearchInput("");
      setSearch("");
      setStatus("");
      setPage(1);

      setSuccessMessage("Customer registered successfully!");

      await fetchCustomers({
        page: 1,
        search: "",
        status: "",
      });
    } catch (err) {
      console.error("Register Customer Error:", err);

      setFormError(
        err.response?.data?.message || "Unable to register customer.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Format Date
  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Customer Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage and monitor all registered bank customers.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={openAddModal}
            className="flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700"
          >
            <Plus size={18} />
            Add Customer
          </button>

          <button
            onClick={() => fetchCustomers()}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <p>{successMessage}</p>

          <button
            onClick={() => setSuccessMessage("")}
            className="text-green-700 hover:text-green-900"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Customer Statistics */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Users size={24} />
          </div>

          <div>
            <p className="text-sm text-slate-500">Total Customers</p>

            <h2 className="mt-1 text-2xl font-bold text-slate-800">
              {meta.total.toLocaleString("en-IN")}
            </h2>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row">
          <form onSubmit={handleSearch} className="flex flex-1 gap-2">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, email, phone or customer number..."
                className="w-full rounded-lg border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
              />
            </div>

            <button
              type="submit"
              className="rounded-lg bg-amber-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-amber-700"
            >
              Search
            </button>
          </form>

          <select
            value={status}
            onChange={handleStatusChange}
            className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 outline-none focus:border-amber-500"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Customer Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-bold text-slate-800">All Customers</h2>

            <p className="mt-1 text-xs text-slate-500">
              Showing {customers.length} of {meta.total} customers
            </p>
          </div>

          <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
            Page {meta.page} of {meta.totalPages}
          </span>
        </div>

        {error ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <AlertCircle size={35} className="text-red-500" />

            <h3 className="mt-3 font-semibold text-slate-800">
              Unable to load customers
            </h3>

            <p className="mt-2 text-sm text-red-600">{error}</p>

            <button
              onClick={() => fetchCustomers()}
              className="mt-4 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Try Again
            </button>
          </div>
        ) : loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-amber-600 border-t-transparent" />

            <p className="mt-4 text-sm text-slate-500">Loading customers...</p>
          </div>
        ) : customers.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
            <Users size={40} className="text-slate-300" />

            <h3 className="mt-4 font-semibold text-slate-700">
              No customers found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              No customer records match your search or selected filter.
            </p>

            <button
              onClick={openAddModal}
              className="mt-5 flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
            >
              <UserPlus size={17} />
              Add First Customer
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-4 font-semibold">Customer</th>
                  <th className="px-5 py-4 font-semibold">Customer ID</th>
                  <th className="px-5 py-4 font-semibold">Contact</th>
                  <th className="px-5 py-4 font-semibold">Branch</th>
                  <th className="px-5 py-4 font-semibold">Joined Date</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 text-center font-semibold">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {customers.map((customer) => (
                  <tr
                    key={customer._id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 font-bold text-amber-700">
                          {customer.fullName?.charAt(0)?.toUpperCase() || "C"}
                        </div>

                        <div>
                          <p className="font-semibold text-slate-800">
                            {customer.fullName}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {customer.username || "No username"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-slate-600">
                      {customer.customerNumber || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Mail size={14} className="text-slate-400" />
                        {customer.email}
                      </div>

                      <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                        <Phone size={13} className="text-slate-400" />
                        {customer.phone || "—"}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-slate-700">
                        {customer.branch?.name || "—"}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {customer.branch?.code || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {formatDate(customer.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={customer.status} />
                    </td>

                    <td className="px-5 py-4 text-center">
                      <button
                        type="button"
                        title="View customer"
                        onClick={() =>
                          window.alert(
                            `Customer: ${customer.fullName}\nCustomer ID: ${customer.customerNumber}`,
                          )
                        }
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-amber-600 transition hover:bg-amber-50"
                      >
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && customers.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 px-5 py-4">
            <p className="text-sm text-slate-500">
              Page {meta.page} of {meta.totalPages} ({meta.total} total records)
            </p>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((prev) => prev - 1)}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                disabled={page >= meta.totalPages}
                onClick={() => setPage((prev) => prev + 1)}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Customer Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-6"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeAddModal();
          }}
        >
          <div className="flex max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <UserPlus size={21} />
                  </div>

                  <h2 className="text-xl font-bold text-slate-800">
                    Add New Customer
                  </h2>
                </div>

                <p className="mt-2 text-sm text-slate-500">
                  Register a new customer in Paramount Bank.
                </p>
              </div>

              <button
                type="button"
                onClick={closeAddModal}
                disabled={saving}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={22} />
              </button>
            </div>

            {/* Modal Form */}
            <form
              onSubmit={handleAddCustomer}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
                {/* Form Error */}
                {formError && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    <p>{formError}</p>
                  </div>
                )}

                {/* Personal Information */}
                <section>
                  <SectionHeading
                    icon={Users}
                    title="Personal Information"
                    description="Enter the customer's basic information."
                  />

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className={labelClass}>
                        Full Name <span className="text-red-500">*</span>
                      </label>

                      <input
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleFormChange}
                        placeholder="Enter full name"
                        className={inputClass}
                        minLength={2}
                        maxLength={120}
                        required
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Email Address <span className="text-red-500">*</span>
                      </label>

                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleFormChange}
                        placeholder="example@email.com"
                        className={inputClass}
                        required
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Phone Number <span className="text-red-500">*</span>
                      </label>

                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleFormChange}
                        placeholder="Enter phone number"
                        className={inputClass}
                        pattern="[+]?[0-9 -]{7,20}"
                        required
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Date of Birth <span className="text-red-500">*</span>
                      </label>

                      <input
                        type="date"
                        name="dateOfBirth"
                        value={formData.dateOfBirth}
                        onChange={handleFormChange}
                        max={(() => {
                          const d = new Date();
                          d.setFullYear(d.getFullYear() - 18);
                          return d.toISOString().split("T")[0];
                        })()}
                        className={inputClass}
                        required
                      />
                    </div>
                  </div>
                </section>

                {/* Address Information */}
                <section>
                  <SectionHeading
                    icon={MapPin}
                    title="Address Information"
                    description="Enter the customer's residential address."
                  />

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="md:col-span-2">
                      <label className={labelClass}>Address Line 1</label>

                      <input
                        name="address.line1"
                        value={formData.address.line1}
                        onChange={handleFormChange}
                        placeholder="House number, street, locality"
                        className={inputClass}
                        maxLength={100}
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className={labelClass}>Address Line 2</label>

                      <input
                        name="address.line2"
                        value={formData.address.line2}
                        onChange={handleFormChange}
                        placeholder="Landmark or additional address"
                        className={inputClass}
                        maxLength={100}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>City</label>

                      <input
                        name="address.city"
                        value={formData.address.city}
                        onChange={handleFormChange}
                        placeholder="Enter city"
                        className={inputClass}
                        maxLength={100}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>State</label>

                      <input
                        name="address.state"
                        value={formData.address.state}
                        onChange={handleFormChange}
                        placeholder="Enter state"
                        className={inputClass}
                        maxLength={100}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Postal Code</label>

                      <input
                        name="address.postalCode"
                        value={formData.address.postalCode}
                        onChange={handleFormChange}
                        placeholder="Enter postal code"
                        className={inputClass}
                        maxLength={100}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Country</label>

                      <input
                        name="address.country"
                        value={formData.address.country}
                        onChange={handleFormChange}
                        placeholder="Enter country"
                        className={inputClass}
                        maxLength={100}
                      />
                    </div>
                  </div>
                </section>

                {/* Banking Assignment */}
                <section>
                  <SectionHeading
                    icon={Building2}
                    title="Banking Assignment"
                    description="Assign the customer to a branch and employee."
                  />

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className={labelClass}>
                        Select Branch <span className="text-red-500">*</span>
                      </label>

                      <select
                        name="branch"
                        value={formData.branch}
                        onChange={handleFormChange}
                        className={inputClass}
                        required
                        disabled={branchLoading}
                      >
                        <option value="">
                          {branchLoading
                            ? "Loading branches..."
                            : "Select a branch"}
                        </option>

                        {branches.map((branch) => (
                          <option key={branch._id} value={branch._id}>
                            {branch.name} ({branch.code})
                          </option>
                        ))}
                      </select>

                      {!branchLoading && branches.length === 0 && (
                        <p className="mt-2 text-xs text-red-500">
                          No active branches available.
                        </p>
                      )}
                    </div>

                    <div>
                      <label className={labelClass}>Assigned Employee</label>

                      <select
                        name="assignedEmployee"
                        value={formData.assignedEmployee}
                        onChange={handleFormChange}
                        className={inputClass}
                        disabled={
                          !formData.branch ||
                          employeeLoading ||
                          employees.length === 0
                        }
                      >
                        <option value="">
                          {!formData.branch
                            ? "Select a branch first"
                            : employeeLoading
                              ? "Loading employees..."
                              : employees.length === 0
                                ? "No active employees"
                                : "Select an employee (optional)"}
                        </option>

                        {employees.map((employee) => (
                          <option key={employee._id} value={employee._id}>
                            {employee.fullName} (
                            {employee.employeeCode || "Employee"})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </section>

                {/* Login Credentials */}
                <section>
                  <SectionHeading
                    icon={Save}
                    title="Login Credentials"
                    description="Create the customer's initial login credentials."
                  />

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className={labelClass}>
                        Username
                        <span className="ml-1 text-xs text-slate-400">
                          (Optional)
                        </span>
                      </label>

                      <input
                        name="username"
                        value={formData.username}
                        onChange={handleFormChange}
                        placeholder="e.g. customer123"
                        className={inputClass}
                        minLength={3}
                        maxLength={30}
                        pattern="[a-zA-Z0-9_]{3,30}"
                      />

                      <p className="mt-1 text-xs text-slate-400">
                        3-30 letters, numbers or underscores.
                      </p>
                    </div>

                    <div>
                      <label className={labelClass}>
                        Temporary Password{" "}
                        <span className="text-red-500">*</span>
                      </label>

                      <input
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleFormChange}
                        placeholder="Enter temporary password"
                        className={inputClass}
                        minLength={8}
                        maxLength={64}
                        pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,64}"
                        title="Password must contain uppercase, lowercase, number and symbol."
                        required
                      />

                      <p className="mt-1 text-xs text-slate-400">
                        8-64 characters with uppercase, lowercase, number and
                        symbol.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
                    <p className="text-xs leading-5 text-amber-800">
                      The customer will be required to change this temporary
                      password after their initial login.
                    </p>
                  </div>
                </section>
              </div>

              {/* Modal Footer */}
              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
                <button
                  type="button"
                  onClick={closeAddModal}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || branchLoading || branches.length === 0}
                  className="flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      Registering...
                    </>
                  ) : (
                    <>
                      <UserPlus size={17} />
                      Register Customer
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customers;
