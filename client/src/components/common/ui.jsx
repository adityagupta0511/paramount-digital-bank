import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";

export const inputClass =
  "w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-100 disabled:bg-slate-100";
export const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60";
export const secondaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60";
export const dangerBtn =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60";

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
    <div>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
    {actions}
  </div>
);

export const Card = ({ title, children, className = "" }) => (
  <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
    {title && <h2 className="mb-4 text-lg font-semibold text-slate-900">{title}</h2>}
    {children}
  </section>
);

export const Alert = ({ type = "error", children }) =>
  children ? (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
        type === "error"
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-green-200 bg-green-50 text-green-700"
      }`}
    >
      {type === "error" ? <AlertCircle size={16} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={16} className="mt-0.5 shrink-0" />}
      <span>{children}</span>
    </div>
  ) : null;

export const Field = ({ label, htmlFor, hint, children }) => (
  <div>
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
    {children}
    {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
  </div>
);

export const Pager = ({ meta, page, onPage }) => {
  const pages = meta?.pages || 1;
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
      <span>Page {page} of {pages} · {meta?.total ?? 0} total</span>
      <div className="flex gap-2">
        <button type="button" className={secondaryBtn} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
        <button type="button" className={secondaryBtn} disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
    </div>
  );
};

const PILL = {
  pending: "bg-amber-50 text-amber-700", approved: "bg-green-50 text-green-700",
  rejected: "bg-red-50 text-red-700", cancelled: "bg-slate-100 text-slate-600",
  new: "bg-blue-50 text-blue-700", in_progress: "bg-amber-50 text-amber-700",
  resolved: "bg-green-50 text-green-700", closed: "bg-slate-100 text-slate-600",
};
export const StatusPill = ({ status }) => (
  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${PILL[status] || "bg-slate-100 text-slate-600"}`}>
    {String(status || "—").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase())}
  </span>
);

export const Empty = ({ children }) => (
  <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">{children}</div>
);
export const Loading = () => <div className="p-8 text-center text-sm text-slate-500" role="status">Loading…</div>;
