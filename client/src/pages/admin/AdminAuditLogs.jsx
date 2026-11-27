import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Search,
  RefreshCw,
  CalendarDays,
  UserRound,
  Filter,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  FileText,
  Clock3,
  ShieldCheck,
} from "lucide-react";
import api from "../../services/api";

const PAGE_LIMIT = 20;

const ACTION_SUGGESTIONS = [
  "auth.login",
  "auth.logout",
  "customer.create",
  "account.create",
  "account.freeze",
  "account.activate",
  "transaction.deposit",
  "transaction.withdrawal",
  "transaction.transfer",
  "settings.update",
  "report.export",
];

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const getActorName = (actor) => {
  if (!actor) return "System / Unknown";
  if (typeof actor === "string") return actor;
  return actor.fullName || actor.email || actor._id || "Unknown";
};

const getActorEmail = (actor) =>
  actor && typeof actor === "object" ? actor.email : "";

const getEntityLabel = (log) => {
  if (!log.entityType && !log.entityId) return "—";
  return [log.entityType, log.entityId].filter(Boolean).join(" · ");
};

const AdminAuditLogs = () => {
  const [filters, setFilters] = useState({
    from: "",
    to: "",
    actor: "",
    action: "",
  });
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasLoaded, setHasLoaded] = useState(false);

  const params = useMemo(() => {
    const result = { limit: PAGE_LIMIT };
    Object.entries(filters).forEach(([key, value]) => {
      if (value) result[key] = value;
    });
    return result;
  }, [filters]);

  const fetchLogs = useCallback(
    async (page = 1, currentParams = params) => {
      if (filters.from && filters.to && filters.from > filters.to) {
        setError("From Date cannot be later than To Date.");
        return;
      }

      try {
        setLoading(true);
        setError("");
        const response = await api.get("/admin/audit-logs", {
          params: { ...currentParams, page },
        });

        const data = response.data?.data;
        const list = Array.isArray(data)
          ? data
          : data?.items || data?.logs || data?.results || [];

        const pagination = response.data?.meta || data?.meta || {};
        setLogs(list);
        setMeta({
          page: pagination.page || page,
          limit: pagination.limit || PAGE_LIMIT,
          total: pagination.total ?? list.length,
          totalPages: pagination.totalPages || 1,
        });
        setHasLoaded(true);
      } catch (err) {
        console.error("Failed to load audit logs:", err);
        setError(
          err.response?.data?.message ||
            "Unable to load audit logs. Please check your access and try again.",
        );
        setLogs([]);
        setHasLoaded(false);
      } finally {
        setLoading(false);
      }
    },
    [filters.from, filters.to, params],
  );

  useEffect(() => {
    fetchLogs(1);
  }, []); // Load the latest audit activity when the page opens.

  const updateFilter = (key, value) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
  };

  const handleSearch = (event) => {
    event.preventDefault();
    fetchLogs(1);
  };

  const handleClear = () => {
    const cleared = { from: "", to: "", actor: "", action: "" };
    setFilters(cleared);
    fetchLogs(1, { limit: PAGE_LIMIT });
  };

  const currentStart =
    meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const currentEnd = Math.min(meta.page * meta.limit, meta.total);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Activity size={25} className="text-amber-600" />
            <h1 className="text-2xl font-bold text-slate-900">
              Audit Logs
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Review administrative and banking activities recorded in the system.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchLogs(meta.page)}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh Logs
        </button>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <Filter size={20} />
          </div>
          <div>
            <h2 className="font-bold text-slate-800">Filter Audit Logs</h2>
            <p className="mt-1 text-xs text-slate-500">
              Filter by date, actor user ID or action prefix.
            </p>
          </div>
        </div>

        <form onSubmit={handleSearch} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                From Date
              </label>
              <input
                type="date"
                value={filters.from}
                max={filters.to || undefined}
                onChange={(event) => updateFilter("from", event.target.value)}
                className="w-full min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                To Date
              </label>
              <input
                type="date"
                value={filters.to}
                min={filters.from || undefined}
                onChange={(event) => updateFilter("to", event.target.value)}
                className="w-full min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Actor User ID
              </label>
              <input
                type="text"
                value={filters.actor}
                onChange={(event) => updateFilter("actor", event.target.value.trim())}
                placeholder="Enter MongoDB user ID"
                className="w-full min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Action
              </label>
              <input
                type="text"
                list="audit-action-suggestions"
                value={filters.action}
                onChange={(event) => updateFilter("action", event.target.value)}
                placeholder="e.g. auth.login"
                maxLength={60}
                className="w-full min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
              />
              <datalist id="audit-action-suggestions">
                {ACTION_SUGGESTIONS.map((action) => (
                  <option key={action} value={action} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
            >
              {loading ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : (
                <Search size={16} />
              )}
              Apply Filters
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={loading}
              className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Clear Filters
            </button>
          </div>
        </form>
      </section>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-slate-800">Activity History</h2>
            <p className="mt-1 text-xs text-slate-500">
              {hasLoaded
                ? `${meta.total.toLocaleString("en-IN")} audit record(s) found`
                : "Audit activity will appear here."}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={15} className="text-amber-600" />
            Append-only audit records
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-slate-500">
            <RefreshCw size={20} className="animate-spin text-amber-600" />
            Loading audit logs...
          </div>
        ) : logs.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
            <FileText size={42} className="text-slate-300" />
            <h3 className="mt-3 font-semibold text-slate-700">
              {hasLoaded ? "No Audit Records Found" : "No Audit Data"}
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              {hasLoaded
                ? "No activity matches the selected filters."
                : "Audit records could not be displayed."}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">Date & Time</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">Actor</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">Role</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">Action</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">Entity</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">IP Address</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">Metadata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((log, index) => (
                    <tr
                      key={log._id || `${meta.page}-${index}`}
                      className="align-top hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 size={14} className="text-slate-400" />
                          {formatDate(log.createdAt)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-800">
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                            <UserRound size={15} />
                          </span>
                          <span>
                            <span className="block whitespace-nowrap font-semibold">
                              {getActorName(log.actor)}
                            </span>
                            {getActorEmail(log.actor) && (
                              <span className="block text-xs text-slate-500">
                                {getActorEmail(log.actor)}
                              </span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm capitalize text-slate-600">
                        {log.actorRole || log.actor?.role || "—"}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span className="inline-flex rounded-md bg-amber-50 px-2.5 py-1 font-medium text-amber-700">
                          {log.action || "—"}
                        </span>
                      </td>
                      <td className="max-w-xs break-all px-4 py-3 text-sm text-slate-600">
                        {getEntityLabel(log)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                        {log.ip || "—"}
                      </td>
                      <td className="max-w-sm px-4 py-3 text-xs text-slate-500">
                        {log.metadata && Object.keys(log.metadata).length > 0 ? (
                          <pre className="max-h-24 overflow-auto whitespace-pre-wrap break-all rounded bg-slate-50 p-2">
                            {JSON.stringify(log.metadata, null, 2)}
                          </pre>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
              <p className="text-sm text-slate-500">
                Showing {currentStart}–{currentEnd} of {meta.total}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchLogs(Math.max(1, meta.page - 1))}
                  disabled={meta.page <= 1 || loading}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} /> Previous
                </button>
                <span className="px-2 text-sm font-semibold text-slate-700">
                  {meta.page} / {meta.totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => fetchLogs(Math.min(meta.totalPages, meta.page + 1))}
                  disabled={meta.page >= meta.totalPages || loading}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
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

export default AdminAuditLogs;
