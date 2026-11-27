import { useEffect, useState } from "react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Alert, Card, Empty, Field, PageHeader, inputClass, primaryBtn } from "../../components/common/ui";
import { PASSWORD_HINT, PASSWORD_REGEX, errMsg, formatDate, getData } from "../../utils/format";

// Same page for admin, employee and customer (/admin/security, /employee/security, /customer/security).
const Security = () => {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [activity, setActivity] = useState(null);
  const [activityError, setActivityError] = useState("");

  const loadActivity = () =>
    api.get("/auth/login-activity")
      .then((r) => setActivity(getData(r) || []))
      .catch((e) => setActivityError(errMsg(e, "Could not load sign-in history.")));
  useEffect(() => { loadActivity(); }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setOk("");
    if (!PASSWORD_REGEX.test(form.newPassword)) return setError(`New password must be ${PASSWORD_HINT}`);
    if (form.newPassword !== form.confirm) return setError("The two new passwords do not match.");
    setSaving(true);
    try {
      const res = await api.post("/auth/change-password", { currentPassword: form.currentPassword, newPassword: form.newPassword });
      const newUser = getData(res)?.user;
      if (newUser) updateUser(newUser); // clears the "must change password" notice
      setForm({ currentPassword: "", newPassword: "", confirm: "" });
      setOk("Password changed. Your other sessions have been signed out.");
      loadActivity();
    } catch (err) {
      setError(errMsg(err, "Could not change the password."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Security" subtitle="Change your password and review recent sign-ins." />

      {user?.mustChangePassword && (
        <Alert>Your password was set by the bank. Please choose your own password now.</Alert>
      )}

      <Card title="Change password" className="max-w-xl">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Current password" htmlFor="current-password">
            <input id="current-password" type="password" autoComplete="current-password" required value={form.currentPassword} onChange={set("currentPassword")} className={inputClass} />
          </Field>
          <Field label="New password" htmlFor="new-password" hint={PASSWORD_HINT}>
            <input id="new-password" type="password" autoComplete="new-password" required value={form.newPassword} onChange={set("newPassword")} className={inputClass} />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm-password">
            <input id="confirm-password" type="password" autoComplete="new-password" required value={form.confirm} onChange={set("confirm")} className={inputClass} />
          </Field>
          <Alert>{error}</Alert>
          <Alert type="success">{ok}</Alert>
          <button type="submit" disabled={saving} className={primaryBtn}>{saving ? "Saving…" : "Change password"}</button>
        </form>
      </Card>

      <Card title="Recent sign-ins">
        <Alert>{activityError}</Alert>
        {activity && activity.length === 0 && <Empty>No sign-in history yet.</Empty>}
        {activity && activity.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr><th className="py-2 pr-4">When</th><th className="py-2 pr-4">Result</th><th className="py-2 pr-4">IP address</th><th className="py-2">Device</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activity.map((a) => (
                  <tr key={a._id}>
                    <td className="py-2 pr-4 whitespace-nowrap">{formatDate(a.createdAt)}</td>
                    <td className="py-2 pr-4">{a.success ? <span className="text-green-700">Success</span> : <span className="text-red-600">Failed{a.reason ? ` (${a.reason.replace(/_/g, " ")})` : ""}</span>}</td>
                    <td className="py-2 pr-4">{a.ip || "—"}</td>
                    <td className="py-2 max-w-xs truncate" title={a.userAgent}>{a.userAgent || "—"}</td>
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

export default Security;
