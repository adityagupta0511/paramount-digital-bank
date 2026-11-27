import { useState } from "react";
import { Alert, Card, secondaryBtn, inputClass } from "./ui";
import { blobErrMsg, downloadFile } from "../../utils/format";

// Account statement download (PDF or CSV) for an optional date range.
export const StatementCard = ({ accountId }) => {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const get = async (format) => {
    setError("");
    if (from && to && from > to) return setError("The start date must be before the end date.");
    setBusy(format);
    try {
      await downloadFile(`/statements/accounts/${accountId}`, { format, ...(from ? { from } : {}), ...(to ? { to } : {}) }, `statement.${format}`);
    } catch (err) {
      setError(await blobErrMsg(err, "Could not download the statement."));
    } finally { setBusy(""); }
  };

  return (
    <Card title="Account statement">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="st-from" className="mb-1.5 block text-sm font-medium text-slate-700">From</label>
          <input id="st-from" type="date" className={`${inputClass} w-auto`} value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label htmlFor="st-to" className="mb-1.5 block text-sm font-medium text-slate-700">To</label>
          <input id="st-to" type="date" className={`${inputClass} w-auto`} value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
        </div>
        <button type="button" className={secondaryBtn} disabled={Boolean(busy)} onClick={() => get("pdf")}>{busy === "pdf" ? "Preparing…" : "Download PDF"}</button>
        <button type="button" className={secondaryBtn} disabled={Boolean(busy)} onClick={() => get("csv")}>{busy === "csv" ? "Preparing…" : "Download CSV"}</button>
      </div>
      <div className="mt-3"><Alert>{error}</Alert></div>
    </Card>
  );
};

export const ReceiptButton = ({ transactionId }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const go = async () => {
    setError(""); setBusy(true);
    try { await downloadFile(`/receipts/transactions/${transactionId}`, { format: "pdf" }, "receipt.pdf"); }
    catch (err) { setError(await blobErrMsg(err, "Receipt unavailable")); }
    finally { setBusy(false); }
  };
  return (
    <div>
      <button type="button" onClick={go} disabled={busy} className="text-sm font-medium text-amber-700 hover:underline disabled:opacity-60">{busy ? "…" : "Receipt"}</button>
      {error && <div role="alert" className="text-xs text-red-600">{error}</div>}
    </div>
  );
};
