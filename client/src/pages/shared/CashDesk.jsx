import { useEffect, useRef, useState } from "react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Alert, Card, Empty, Field, PageHeader, inputClass, primaryBtn, secondaryBtn } from "../../components/common/ui";
import { blobErrMsg, downloadFile, errMsg, formatDate, formatMoney, getData, newIdempotencyKey } from "../../utils/format";

// Deposits and withdrawals for admin and employees.
// One idempotency key is created per form and only changes after a finished request,
// so a double click or a retry can never move money twice.
const CashDesk = () => {
  const { user } = useAuth();
  const perms = user?.permissions || [];
  const isAdmin = user?.role === "admin";
  const canDeposit = isAdmin || perms.includes("process_deposits");
  const canWithdraw = isAdmin || perms.includes("process_withdrawals");

  const [type, setType] = useState(canDeposit ? "deposit" : "withdrawal");
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);
  const [account, setAccount] = useState(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState(null);
  const [recent, setRecent] = useState([]);
  const keyRef = useRef(newIdempotencyKey());

  const loadRecent = async () => {
    try {
      const [d, w] = await Promise.all([
        canDeposit ? api.get("/deposits", { params: { limit: 5 } }) : Promise.resolve(null),
        canWithdraw ? api.get("/withdrawals", { params: { limit: 5 } }) : Promise.resolve(null),
      ]);
      const all = [...(getData(d) || []), ...(getData(w) || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setRecent(all.slice(0, 8));
    } catch { /* the recent list is optional */ }
  };
  useEffect(() => { loadRecent(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const findAccounts = async (e) => {
    e.preventDefault();
    setError(""); setSearched(false);
    try {
      const res = await api.get("/accounts", { params: { search: search.trim(), limit: 8, status: "active" } });
      setResults(getData(res) || []);
      setSearched(true);
    } catch (err) {
      setError(errMsg(err, "Could not search accounts."));
    }
  };

  const reset = () => { keyRef.current = newIdempotencyKey(); setAmount(""); setNote(""); };

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setOutcome(null);
    if (!account) return setError("Choose an account first.");
    if (!/^\d+(\.\d{1,4})?$/.test(amount) || Number(amount) <= 0) return setError("Enter a valid amount greater than zero, for example 2500.50");
    setBusy(true);
    try {
      const res = await api.post(type === "deposit" ? "/deposits" : "/withdrawals",
        { account: account._id, amount, ...(note.trim() ? { description: note.trim() } : {}) },
        { headers: { "Idempotency-Key": keyRef.current } });
      const data = getData(res);
      setOutcome({ queued: res.status === 202 || data?.status === "pending", data, type });
      reset();
      // refresh the shown balance
      api.get(`/accounts/${account._id}`).then((r) => setAccount(getData(r))).catch(() => {});
      loadRecent();
    } catch (err) {
      setError(errMsg(err, "The request failed. Nothing was changed."));
      // keep the same key: if the server did process it, a retry returns the same result instead of paying twice
    } finally {
      setBusy(false);
    }
  };

  const receipt = async () => {
    const id = outcome?.data?._id;
    if (!id) return;
    try { await downloadFile(`/receipts/transactions/${id}`, { format: "pdf" }, "receipt.pdf"); }
    catch (err) { setError(await blobErrMsg(err, "Could not download the receipt.")); }
  };

  if (!canDeposit && !canWithdraw) {
    return (<div><PageHeader title="Cash desk" /><Alert>You do not have permission to process deposits or withdrawals.</Alert></div>);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Cash desk" subtitle="Deposit or withdraw money. Large amounts are sent to an admin for approval first." />

      <Card title="1. Find the account">
        <form onSubmit={findAccounts} className="flex flex-wrap gap-3">
          <input aria-label="Search accounts" className={`${inputClass} max-w-sm`} placeholder="Account number or customer name" value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="submit" className={secondaryBtn}>Search</button>
        </form>
        {searched && results.length === 0 && <div className="mt-3"><Empty>No active accounts found.</Empty></div>}
        {results.length > 0 && (
          <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200">
            {results.map((a) => (
              <li key={a._id}>
                <button type="button" onClick={() => { setAccount(a); setOutcome(null); setError(""); reset(); }} className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm hover:bg-amber-50 ${account?._id === a._id ? "bg-amber-50" : ""}`}>
                  <span><span className="font-medium">{a.accountNumber}</span> · {a.customer?.fullName || "Customer"} · {a.type}</span>
                  <span className="font-semibold">{a.balanceFormatted || formatMoney(a.balance, a.currency)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="2. Enter the amount">
        {account ? (
          <form onSubmit={submit} className="max-w-xl space-y-4">
            <div className="rounded-xl bg-slate-50 p-3 text-sm">
              <div className="font-medium">{account.accountNumber} · {account.customer?.fullName}</div>
              <div className="text-slate-600">Balance: <strong>{account.balanceFormatted || formatMoney(account.balance, account.currency)}</strong></div>
            </div>
            <div className="flex gap-2" role="radiogroup" aria-label="Transaction type">
              {canDeposit && <button type="button" role="radio" aria-checked={type === "deposit"} className={type === "deposit" ? primaryBtn : secondaryBtn} onClick={() => { setType("deposit"); reset(); }}>Deposit</button>}
              {canWithdraw && <button type="button" role="radio" aria-checked={type === "withdrawal"} className={type === "withdrawal" ? primaryBtn : secondaryBtn} onClick={() => { setType("withdrawal"); reset(); }}>Withdrawal</button>}
            </div>
            <Field label={`Amount (${account.currency?.code || ""})`} htmlFor="cash-amount">
              <input id="cash-amount" inputMode="decimal" className={inputClass} placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value.trim())} required />
            </Field>
            <Field label="Note (optional)" htmlFor="cash-note">
              <input id="cash-note" className={inputClass} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <Alert>{error}</Alert>
            <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Processing…" : type === "deposit" ? "Confirm deposit" : "Confirm withdrawal"}</button>
          </form>
        ) : (<Empty>Choose an account above to continue.</Empty>)}
        {!account && <div className="mt-3"><Alert>{error}</Alert></div>}
        {outcome && (
          <div className="mt-4 space-y-3">
            <Alert type="success">
              {outcome.queued
                ? "This amount needs approval. The request was sent to an admin and no money has moved yet."
                : `${outcome.type === "deposit" ? "Deposit" : "Withdrawal"} completed.`}
            </Alert>
            {!outcome.queued && outcome.data?._id && <button type="button" className={secondaryBtn} onClick={receipt}>Download receipt (PDF)</button>}
          </div>
        )}
      </Card>

      <Card title="Recent cash transactions">
        {recent.length === 0 ? <Empty>Nothing yet.</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500"><tr><th className="py-2 pr-4">When</th><th className="py-2 pr-4">Type</th><th className="py-2 pr-4">Account</th><th className="py-2">Amount</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {recent.map((t) => (
                  <tr key={t._id}>
                    <td className="py-2 pr-4 whitespace-nowrap">{formatDate(t.createdAt)}</td>
                    <td className="py-2 pr-4">{String(t.type).replace(/_/g, " ")}</td>
                    <td className="py-2 pr-4">{t.account?.accountNumber || "—"}</td>
                    <td className="py-2">{formatMoney(t.amount, t.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default CashDesk;
