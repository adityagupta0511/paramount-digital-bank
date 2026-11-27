import { useCallback, useEffect, useState } from "react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Alert, Card, Empty, Loading, PageHeader, Pager, StatusPill, dangerBtn, inputClass, primaryBtn, secondaryBtn } from "../../components/common/ui";
import { errMsg, formatDate, formatMoney, getData, getMeta, humanize } from "../../utils/format";

// Maker-checker screen. Admin (the checker) approves or rejects; everybody sees their own requests.
// Employees (the makers) can follow the status and cancel their own pending requests.
const Approvals = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState(null);
  const [meta, setMeta] = useState({});
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busyId, setBusyId] = useState("");
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await api.get("/approvals", { params: { page, limit: 10, ...(status ? { status } : {}) } });
      setItems(getData(res) || []);
      setMeta(getMeta(res));
    } catch (err) {
      setItems([]);
      setError(errMsg(err, "Could not load approval requests."));
    }
  }, [page, status]);
  useEffect(() => { load(); }, [load]);

  const act = async (id, action, body = {}) => {
    setBusyId(id); setError(""); setOk("");
    try {
      await api.post(`/approvals/${id}/${action}`, body);
      setOk(action === "approve" ? "Request approved and executed." : action === "reject" ? "Request rejected. No money was moved." : "Request cancelled.");
      setRejecting(null); setReason("");
      await load();
    } catch (err) {
      setError(errMsg(err, `Could not ${action} the request.`));
      await load();
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approvals"
        subtitle={isAdmin ? "Review requests that need a second person's approval before money moves." : "Requests you sent for approval. An admin must approve them before they run."}
      />
      <Alert>{error}</Alert>
      <Alert type="success">{ok}</Alert>

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <label htmlFor="approval-status" className="text-sm font-medium text-slate-700">Status</label>
          <select id="approval-status" className={`${inputClass} max-w-xs`} value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {items === null && <Loading />}
        {items && items.length === 0 && <Empty>No approval requests found.</Empty>}
        {items && items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Request</th><th className="py-2 pr-4">Account</th>
                  <th className="py-2 pr-4">Amount</th><th className="py-2 pr-4">Requested by</th>
                  <th className="py-2 pr-4">Status</th><th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((r) => {
                  const mine = String(r.requester?._id || r.requester) === String(user?._id || user?.id);
                  return (
                    <tr key={r._id} className="align-top">
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-900">{humanize(r.type)}</div>
                        <div className="max-w-xs text-xs text-slate-500">{r.summary}</div>
                        {r.reason && <div className="text-xs text-slate-500">Reason: {r.reason}</div>}
                        <div className="text-xs text-slate-400">{formatDate(r.createdAt)}</div>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">{r.account?.accountNumber || "—"}</td>
                      <td className="py-3 pr-4 whitespace-nowrap">{r.amount != null ? formatMoney(r.amount, r.currency) : "—"}</td>
                      <td className="py-3 pr-4">{r.requester?.fullName || "—"}<div className="text-xs text-slate-500">{humanize(r.requester?.role)}</div></td>
                      <td className="py-3 pr-4">
                        <StatusPill status={r.status} />
                        {r.reviewer && <div className="mt-1 text-xs text-slate-500">by {r.reviewer.fullName}</div>}
                        {r.reviewNote && <div className="text-xs text-slate-500">{r.reviewNote}</div>}
                      </td>
                      <td className="py-3">
                        {r.status === "pending" && (
                          <div className="flex flex-wrap gap-2">
                            {isAdmin && !mine && (
                              <>
                                <button type="button" className={primaryBtn} disabled={busyId === r._id} onClick={() => act(r._id, "approve")}>Approve</button>
                                <button type="button" className={secondaryBtn} disabled={busyId === r._id} onClick={() => { setRejecting(r._id); setReason(""); }}>Reject</button>
                              </>
                            )}
                            {isAdmin && mine && <span className="text-xs text-slate-500">You cannot approve your own request.</span>}
                            {mine && <button type="button" className={secondaryBtn} disabled={busyId === r._id} onClick={() => act(r._id, "cancel")}>Cancel</button>}
                          </div>
                        )}
                        {rejecting === r._id && (
                          <div className="mt-3 max-w-xs space-y-2">
                            <input aria-label="Rejection reason" className={inputClass} placeholder="Reason for rejecting" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
                            <div className="flex gap-2">
                              <button type="button" className={dangerBtn} disabled={busyId === r._id || reason.trim().length < 3} onClick={() => act(r._id, "reject", { reason: reason.trim() })}>Confirm reject</button>
                              <button type="button" className={secondaryBtn} onClick={() => setRejecting(null)}>Back</button>
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager meta={meta} page={page} onPage={setPage} />
      </Card>
    </div>
  );
};

export default Approvals;
