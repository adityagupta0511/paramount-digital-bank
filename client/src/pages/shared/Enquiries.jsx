import { useCallback, useEffect, useState } from "react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Alert, Card, Empty, Loading, PageHeader, Pager, StatusPill, inputClass, secondaryBtn } from "../../components/common/ui";
import { errMsg, formatDate, getData, getMeta } from "../../utils/format";

const STATUSES = ["new", "in_progress", "resolved", "closed"];

// Website contact enquiries. Admin sees all and can assign them to an employee;
// an employee sees only the ones assigned to them. Both can change the status.
const Enquiries = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const base = isAdmin ? "/admin/contact-enquiries" : "/employees/contact-enquiries";
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState(null);
  const [meta, setMeta] = useState({});
  const [employees, setEmployees] = useState([]);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [open, setOpen] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await api.get(base, { params: { page, limit: 10, ...(status ? { status } : {}), ...(search.trim() ? { search: search.trim() } : {}) } });
      setItems(getData(res) || []);
      setMeta(getMeta(res));
    } catch (err) {
      setItems([]);
      setError(errMsg(err, "Could not load enquiries."));
    }
  }, [base, page, status, search]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!isAdmin) return;
    api.get("/employees", { params: { limit: 100, status: "active" } })
      .then((r) => setEmployees(getData(r) || []))
      .catch(() => {});
  }, [isAdmin]);

  const patch = async (id, part, body, message) => {
    setError(""); setOk("");
    try {
      await api.patch(`${base}/${id}/${part}`, body);
      setOk(message);
      await load();
    } catch (err) {
      setError(errMsg(err, "Could not update the enquiry."));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Contact enquiries" subtitle={isAdmin ? "Messages sent from the website contact form." : "Enquiries assigned to you."} />
      <Alert>{error}</Alert>
      <Alert type="success">{ok}</Alert>
      <Card>
        <form className="mb-4 flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); setPage(1); load(); }}>
          <input aria-label="Search enquiries" className={`${inputClass} max-w-xs`} placeholder="Search name, email, phone" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select aria-label="Filter by status" className={`${inputClass} max-w-[12rem]`} value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
          </select>
        </form>
        {items === null && <Loading />}
        {items && items.length === 0 && <Empty>No enquiries found.</Empty>}
        {items && items.length > 0 && (
          <ul className="divide-y divide-slate-100">
            {items.map((q) => (
              <li key={q._id} className="py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-slate-900">{q.subject}</div>
                    <div className="text-sm text-slate-600">{q.name} · {q.email} · {q.phone}</div>
                    <div className="text-xs text-slate-400">{formatDate(q.createdAt)}{q.assignedEmployee?.fullName ? ` · assigned to ${q.assignedEmployee.fullName}` : ""}</div>
                  </div>
                  <StatusPill status={q.status} />
                </div>
                <button type="button" className="mt-2 text-sm font-medium text-amber-700" onClick={() => setOpen(open === q._id ? null : q._id)}>{open === q._id ? "Hide message" : "Read message"}</button>
                {open === q._id && <p className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{q.message}</p>}
                <div className="mt-3 flex flex-wrap gap-3">
                  <select aria-label={`Status of ${q.subject}`} className={`${inputClass} max-w-[12rem]`} value={q.status} onChange={(e) => patch(q._id, "status", { status: e.target.value }, "Status updated.")}>
                    {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                  </select>
                  {isAdmin && (
                    <select aria-label={`Assign ${q.subject}`} className={`${inputClass} max-w-[14rem]`} value={q.assignedEmployee?._id || q.assignedEmployee || ""} onChange={(e) => e.target.value && patch(q._id, "assign", { employeeId: e.target.value }, "Enquiry assigned.")}>
                      <option value="">Assign to employee…</option>
                      {employees.map((emp) => <option key={emp._id} value={emp._id}>{emp.fullName}</option>)}
                    </select>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pager meta={meta} page={page} onPage={setPage} />
      </Card>
    </div>
  );
};

export default Enquiries;
