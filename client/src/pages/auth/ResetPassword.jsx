import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../../services/api";
import { Alert, Field, inputClass, primaryBtn } from "../../components/common/ui";
import { PASSWORD_HINT, PASSWORD_REGEX, errMsg } from "../../utils/format";

// Opened from the link in the reset email: /reset-password?token=...
const ResetPassword = () => {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!PASSWORD_REGEX.test(password)) return setError(`Password must be ${PASSWORD_HINT}`);
    if (password !== confirm) return setError("The two passwords do not match.");
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, newPassword: password });
      setDone(true);
    } catch (err) {
      setError(errMsg(err, "Unable to reset the password. The link may have expired."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
        <div role="note" className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-left text-xs leading-5 text-amber-950">
          <strong className="block">Educational portfolio demo — not a real financial institution.</strong>
          Use test accounts only. Never enter real banking credentials, OTPs, PINs, card details, or identity information.
        </div>
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-600 text-2xl font-bold text-white">P</div>
          <h1 className="text-2xl font-bold text-slate-900">Set a new password</h1>
        </div>

        {!token ? (
          <div className="space-y-4">
            <Alert>This reset link is missing its token. Please request a new one.</Alert>
            <Link to="/forgot-password" className="block text-center text-sm font-medium text-amber-700">Request a new link</Link>
          </div>
        ) : done ? (
          <div className="space-y-4">
            <Alert type="success">Your password has been changed. You can log in now.</Alert>
            <Link to="/" className={`${primaryBtn} w-full`}>Go to the home page to log in</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <Field label="New password" htmlFor="new-password" hint={PASSWORD_HINT}>
              <input id="new-password" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Confirm new password" htmlFor="confirm-password">
              <input id="confirm-password" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputClass} />
            </Field>
            <Alert>{error}</Alert>
            <button type="submit" disabled={loading} className={`${primaryBtn} w-full`}>{loading ? "Saving…" : "Change password"}</button>
            <Link to="/" className="block text-center text-sm font-medium text-amber-700">Back to home</Link>
          </form>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;
