import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const LoginForm = ({ role, title, subtitle }) => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await login({
        identifier: identifier.trim(),
        password,
        role,
      });

      const roleRoutes = {
        admin: "/admin",
        employee: "/employee",
        customer: "/customer",
      };

      navigate(data.redirectTo || roleRoutes[role], {
        replace: true,
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Demo sign-in failed. Check the test credentials and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
      <div
        role="note"
        className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-left text-xs leading-5 text-amber-950"
      >
        <strong className="block">Educational demo only — not a real bank.</strong>
        This fictional project is not affiliated with any real financial institution. Use test credentials only.
        Never enter a real banking password, OTP, PIN, card number, or personal account credentials.
      </div>

      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-600 text-2xl font-bold text-white">
          P
        </div>

        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>

        <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="identifier"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Email / Login ID
          </label>

          <input
            id="identifier"
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Enter your demo login ID"
            autoComplete="username"
            required
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-100"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Password
          </label>

          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your demo password"
              autoComplete="current-password"
              required
              className="w-full rounded-lg border border-slate-300 px-4 py-3 pr-20 text-sm outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-100"
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-amber-700"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-sm font-medium text-amber-700 hover:text-amber-800"
          >
            Demo Password Help
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-amber-600 px-4 py-3 font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign In to Demo"}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-400">
        Portfolio Demo | Simulated Authentication
      </p>
    </div>
  );
};

export default LoginForm;
