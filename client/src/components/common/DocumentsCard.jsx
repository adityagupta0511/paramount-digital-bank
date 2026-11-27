import { useCallback, useEffect, useRef, useState } from "react";
import api from "../../services/api";
import { Alert, Card, Empty, secondaryBtn, dangerBtn, primaryBtn, inputClass } from "./ui";
import { blobErrMsg, downloadFile, errMsg, formatDate, getData, humanize } from "../../utils/format";

const KINDS = [
  ["identity_document", "ID proof"],
  ["address_proof", "Address proof"],
  ["profile_document", "Other document"],
];
const MAX = 5 * 1024 * 1024;

// Documents of ONE customer.
//  - customer looking at own profile: pass no customerId (uses /uploads/me/documents)
//  - staff looking at a customer: pass customerId and readOnly (staff can view and download, not upload)
const DocumentsCard = ({ customerId, readOnly = false }) => {
  const mine = !customerId;
  const listUrl = mine ? "/uploads/me/documents" : `/uploads/customers/${customerId}/documents`;
  const [docs, setDocs] = useState(null);
  const [kind, setKind] = useState("identity_document");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    try { setDocs(getData(await api.get(listUrl)) || []); }
    catch (err) { setDocs([]); setError(errMsg(err, "Could not load documents.")); }
  }, [listUrl]);
  useEffect(() => { load(); }, [load]);

  const upload = async (e) => {
    e.preventDefault();
    setError(""); setOk("");
    const file = fileRef.current?.files?.[0];
    if (!file) return setError("Choose a file first.");
    if (!["application/pdf", "image/png", "image/jpeg"].includes(file.type)) return setError("Only PDF, PNG or JPEG files are allowed.");
    if (file.size > MAX) return setError("The file must be 5 MB or smaller.");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("kind", kind);
    setBusy(true);
    try {
      await api.post(listUrl, fd);
      setOk("Document uploaded.");
      if (fileRef.current) fileRef.current.value = "";
      await load();
    } catch (err) { setError(errMsg(err, "Upload failed.")); }
    finally { setBusy(false); }
  };

  const download = async (d) => {
    setError("");
    try { await downloadFile(`/uploads/${d._id}/download`, undefined, d.originalName || "document"); }
    catch (err) { setError(await blobErrMsg(err, "Could not download the file.")); }
  };

  const remove = async (d) => {
    if (!window.confirm(`Delete "${d.originalName}"?`)) return;
    setError(""); setOk("");
    try { await api.delete(`/uploads/${d._id}`); setOk("Document deleted."); await load(); }
    catch (err) { setError(errMsg(err, "Could not delete the document.")); }
  };

  return (
    <Card title="Documents">
      <Alert>{error}</Alert>
      <Alert type="success">{ok}</Alert>
      {!readOnly && (
        <form onSubmit={upload} className="my-4 flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="doc-kind" className="mb-1.5 block text-sm font-medium text-slate-700">Type</label>
            <select id="doc-kind" className={`${inputClass} w-auto`} value={kind} onChange={(e) => setKind(e.target.value)}>
              {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="doc-file" className="mb-1.5 block text-sm font-medium text-slate-700">File (PDF, PNG or JPEG, max 5 MB)</label>
            <input id="doc-file" ref={fileRef} type="file" accept="application/pdf,image/png,image/jpeg" className="text-sm" />
          </div>
          <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Uploading…" : "Upload"}</button>
        </form>
      )}
      {docs === null ? <div className="text-sm text-slate-500">Loading…</div> : docs.length === 0 ? <Empty>No documents uploaded yet.</Empty> : (
        <ul className="divide-y divide-slate-100">
          {docs.map((d) => (
            <li key={d._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div>
                <div className="font-medium text-slate-900">{d.originalName}</div>
                <div className="text-xs text-slate-500">{humanize(d.kind)} · {formatDate(d.createdAt)} · {Math.max(1, Math.round((d.size || 0) / 1024))} KB</div>
              </div>
              <div className="flex gap-2">
                <button type="button" className={secondaryBtn} onClick={() => download(d)}>Download</button>
                {!readOnly && <button type="button" className={dangerBtn} onClick={() => remove(d)}>Delete</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
};

export default DocumentsCard;
