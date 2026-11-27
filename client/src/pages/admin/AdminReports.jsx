import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FileText,
  FileSpreadsheet,
  FileDown,
  RefreshCw,
  Search,
  Download,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  BarChart3,
  Users,
  Wallet,
  Building2,
  UserCog,
  ArrowLeftRight,
} from "lucide-react";
import api from "../../services/api";

const PAGE_LIMIT = 20;

const REPORTS = [
  { value: "transactions", label: "Transaction Report", icon: ArrowLeftRight },
  { value: "deposits", label: "Deposit Report", icon: Wallet },
  { value: "withdrawals", label: "Withdrawal Report", icon: Wallet },
  { value: "transfers", label: "Fund Transfer Report", icon: ArrowLeftRight },
  { value: "daily", label: "Daily Transaction Report", icon: CalendarDays },
  { value: "monthly", label: "Monthly Transaction Report", icon: BarChart3 },
  { value: "accounts", label: "Account Report", icon: Wallet },
  { value: "customers", label: "Customer Report", icon: Users },
  { value: "employees", label: "Employee Report", icon: UserCog },
  { value: "branches", label: "Branch Report", icon: Building2 },
];

const STATUS_OPTIONS = [
  "active",
  "inactive",
  "pending",
  "frozen",
  "completed",
  "reversed",
];

const TYPE_OPTIONS = [
  "deposit",
  "withdrawal",
  "transfer_debit",
  "transfer_credit",
  "reversal",
  "adjustment",
  "savings",
  "current",
  "fixed_deposit",
];

const formatCell = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const AdminReports = () => {
  const [kind, setKind] = useState("transactions");
  const [filters, setFilters] = useState({
    from: "",
    to: "",
    branch: "",
    status: "",
    type: "",
  });
  const [report, setReport] = useState(null);
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
    truncated: false,
  });
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState("");
  const [error, setError] = useState("");
  const [hasGenerated, setHasGenerated] = useState(false);
  const [branches, setBranches] = useState([]);

  useEffect(() => {
    const loadBranches = async () => {
      try {
        const response = await api.get("/branches", {
          params: { page: 1, limit: 100 },
        });
        const data = response.data?.data;
        setBranches(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to load branches:", err);
      }
    };

    loadBranches();
  }, []);

  const selectedReport = useMemo(
    () => REPORTS.find((item) => item.value === kind) || REPORTS[0],
    [kind],
  );

  const queryParams = useMemo(() => {
    const params = {
      page: meta.page,
      limit: PAGE_LIMIT,
      format: "json",
    };
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params[key] = value;
    });
    return params;
  }, [filters, meta.page]);

  const fetchReport = useCallback(
    async (page = 1) => {
      if (filters.from && filters.to && filters.from > filters.to) {
        setError("From Date cannot be later than To Date.");
        return;
      }

      try {
        setLoading(true);
        setError("");
        const params = { ...queryParams, page };
        const response = await api.get(`/reports/${kind}`, { params });
        const data = response.data?.data || {};

        setReport(data);
        setMeta({
          page: response.data?.meta?.page || page,
          limit: response.data?.meta?.limit || PAGE_LIMIT,
          total: response.data?.meta?.total ?? data.rows?.length ?? 0,
          totalPages: response.data?.meta?.totalPages || 1,
          truncated: Boolean(response.data?.meta?.truncated),
        });
        setHasGenerated(true);
      } catch (err) {
        console.error("Failed to generate report:", err);
        setError(
          err.response?.data?.message ||
            "Unable to generate this report. Please try again.",
        );
        setReport(null);
      } finally {
        setLoading(false);
      }
    },
    [filters, kind, queryParams],
  );

  useEffect(() => {
    // Do not automatically request a report on first page load.
    setReport(null);
    setHasGenerated(false);
    setError("");
    setMeta({
      page: 1,
      limit: PAGE_LIMIT,
      total: 0,
      totalPages: 1,
      truncated: false,
    });
  }, [kind]);

  const handleFilterChange = (name, value) => {
    setFilters((previous) => ({ ...previous, [name]: value }));
    setMeta((previous) => ({ ...previous, page: 1 }));
  };

  const handleGenerate = (event) => {
    event.preventDefault();
    fetchReport(1);
  };

  const handleClear = () => {
    setFilters({ from: "", to: "", branch: "", status: "", type: "" });
    setMeta((previous) => ({ ...previous, page: 1 }));
    setReport(null);
    setHasGenerated(false);
    setError("");
  };

  const handleExport = async (format) => {
    if (!hasGenerated) {
      setError("Please generate a report before exporting.");
      return;
    }

    try {
      setExporting(format);
      setError("");
      const params = { ...queryParams, page: undefined, limit: undefined, format };
      Object.keys(params).forEach((key) => {
        if (params[key] === undefined || params[key] === "") delete params[key];
      });

      const response = await api.get(`/reports/${kind}`, {
        params,
        responseType: "blob",
      });

      const extension = format === "csv" ? "csv" : "pdf";
      const mime =
        format === "csv" ? "text/csv;charset=utf-8" : "application/pdf";
      const blob =
        response.data instanceof Blob
          ? response.data
          : new Blob([response.data], { type: mime });
      downloadBlob(blob, `${kind}-report.${extension}`);
    } catch (err) {
      console.error(`Failed to export ${format}:`, err);
      setError(`Unable to download the ${format.toUpperCase()} report.`);
    } finally {
      setExporting("");
    }
  };

  const columns = report?.columns || [];
  const rows = report?.rows || [];
  const ReportIcon = selectedReport.icon;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Generate, review and export banking reports.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fetchReport(meta.page)}
            disabled={loading || !hasGenerated}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => handleExport("csv")}
            disabled={!hasGenerated || exporting !== ""}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exporting === "csv" ? <RefreshCw size={16} className="animate-spin" /> : <FileSpreadsheet size={16} />}
            CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport("pdf")}
            disabled={!hasGenerated || exporting !== ""}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exporting === "pdf" ? <RefreshCw size={16} className="animate-spin" /> : <FileDown size={16} />}
            PDF
          </button>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <FileText size={21} />
          </div>
          <div>
            <h2 className="font-bold text-slate-800">Report Configuration</h2>
            <p className="mt-1 text-xs text-slate-500">Choose a report and apply filters.</p>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Report Type
            </label>
            <select
              value={kind}
              onChange={(event) => setKind(event.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
            >
              {REPORTS.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">From Date</label>
              <input
                type="date"
                value={filters.from}
                max={filters.to || undefined}
                onChange={(event) => handleFilterChange("from", event.target.value)}
                className="w-full min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">To Date</label>
              <input
                type="date"
                value={filters.to}
                min={filters.from || undefined}
                onChange={(event) => handleFilterChange("to", event.target.value)}
                className="w-full min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Branch</label>
              <select
                value={filters.branch}
                onChange={(event) => handleFilterChange("branch", event.target.value)}
                className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500"
              >
                <option value="">All Branches</option>
                {branches.map((branch) => (
                  <option key={branch._id} value={branch._id}>
                    {branch.name} ({branch.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Status</label>
              <select
                value={filters.status}
                onChange={(event) => handleFilterChange("status", event.target.value)}
                className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500"
              >
                <option value="">All Statuses</option>
                {STATUS_OPTIONS.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Type</label>
              <select
                value={filters.type}
                onChange={(event) => handleFilterChange("type", event.target.value)}
                className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500"
              >
                <option value="">All Types</option>
                {TYPE_OPTIONS.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
            >
              {loading ? <RefreshCw size={16} className="animate-spin" /> : <Search size={16} />}
              Generate Report
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Clear Filters
            </button>
          </div>
        </form>
      </section>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <ReportIcon size={20} />
            </div>
            <div>
              <h2 className="font-bold text-slate-800">{report?.title || selectedReport.label}</h2>
              <p className="mt-1 text-xs text-slate-500">
                {hasGenerated ? `${meta.total.toLocaleString("en-IN")} record(s) found` : "Generate a report to view records"}
              </p>
            </div>
          </div>
          {report?.generatedAt && (
            <p className="text-xs text-slate-500">
              Generated: {new Date(report.generatedAt).toLocaleString("en-IN")}
            </p>
          )}
        </div>

        {loading ? (
          <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-slate-500">
            <RefreshCw size={20} className="animate-spin text-amber-600" />
            Generating report...
          </div>
        ) : !hasGenerated ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
            <FileText size={42} className="text-slate-300" />
            <h3 className="mt-3 font-semibold text-slate-700">No Report Generated</h3>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              Select a report type, apply optional filters and click Generate Report.
            </p>
          </div>
        ) : rows.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center px-5 text-center">
            <FileText size={40} className="text-slate-300" />
            <h3 className="mt-3 font-semibold text-slate-700">No Records Found</h3>
            <p className="mt-1 text-sm text-slate-500">No records match the selected report and filters.</p>
          </div>
        ) : (
          <>
            {report?.filters && (
              <div className="border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs text-slate-600">
                <span className="font-semibold">Applied filters: </span>{report.filters}
              </div>
            )}
            {report?.summary?.length > 0 && (
              <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-5 sm:grid-cols-2 lg:grid-cols-3">
                {report.summary.map((item, index) => (
                  <div key={`${item.label}-${index}`} className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs font-medium capitalize text-slate-500">{item.label}</p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">{item.value}</p>
                  </div>
                ))}
              </div>
            )}
            {meta.truncated && (
              <div className="border-b border-amber-200 bg-amber-50 px-5 py-3 text-xs text-amber-800">
                This report reached the maximum export record limit of 5,000. Apply narrower filters for a more complete result.
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    {columns.map((column) => (
                      <th key={column.key} className="whitespace-nowrap px-4 py-3 font-semibold">
                        {column.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row, index) => (
                    <tr key={row._id || `${meta.page}-${index}`} className="hover:bg-slate-50">
                      {columns.map((column) => (
                        <td key={column.key} className="whitespace-nowrap px-4 py-3 text-sm text-slate-700">
                          {formatCell(row[column.key])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
              <p className="text-sm text-slate-500">
                Showing {meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1}–{Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchReport(Math.max(1, meta.page - 1))}
                  disabled={meta.page <= 1 || loading}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft size={16} /> Previous
                </button>
                <span className="px-2 text-sm font-semibold text-slate-700">{meta.page} / {meta.totalPages}</span>
                <button
                  type="button"
                  onClick={() => fetchReport(Math.min(meta.totalPages, meta.page + 1))}
                  disabled={meta.page >= meta.totalPages || loading}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
};

export default AdminReports;
