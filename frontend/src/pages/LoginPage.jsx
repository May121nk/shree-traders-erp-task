import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../api/client";
import ThemeToggle from "../components/ThemeToggle";

const HIGHLIGHTS = [
  "Server-side GST splits: CGST + SGST (MP) and IGST",
  "Concurrency-safe stock deduction with running ledger",
  "Role-based access control (Admin & Sales User)",
  "Print-ready A4 tax invoices & PDF/Excel exports",
];

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Invalid email or password."));
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(demoEmail, demoPassword) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
  }

  return (
    <div className="relative flex min-h-screen bg-[#F6F7F9] dark:bg-slate-950">
      <div className="absolute right-4 top-4 z-10">
        <ThemeToggle />
      </div>

      {/* Left Brand Panel (Desktop) */}
      <aside className="hidden w-[44%] max-w-xl flex-col justify-between bg-sidebar p-10 text-slate-200 lg:flex">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white shadow-sm">
              ST
            </div>
            <div>
              <p className="text-base font-semibold text-white">
                Shree Traders
              </p>
              <p className="text-xs text-slate-400">
                Mini ERP · Sales &amp; Inventory
              </p>
            </div>
          </div>

          <div className="mt-14">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-sky-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Madhya Pradesh · GST State Code 23
            </span>
            <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-white">
              Wholesale sales, stock ledger &amp; GST billing in one place.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Built to replace manual spreadsheets with accurate tax
              calculation, real-time inventory checks, and auditable order
              workflows.
            </p>

            <ul className="mt-8 space-y-3">
              {HIGHLIGHTS.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-slate-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          Bhopal, Madhya Pradesh · Internal Operations Portal
        </p>
      </aside>

      {/* Right Sign-in Form */}
      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-7 text-center lg:hidden">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-sidebar text-lg font-bold text-white shadow-sm">
              ST
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Shree Traders
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Wholesale Sales &amp; Inventory Management
            </p>
          </div>

          <div className="card p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-slate-900">
              Sign in to continue
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Use your assigned Admin or Sales User credentials.
            </p>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="email" className="label-text">
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@shreetraders.in"
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label htmlFor="password" className="label-text">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-field pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }>
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-2.5">
                <Lock className="h-4 w-4" />
                {submitting ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-200 pt-4">
              <p className="mb-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Quick-fill seeded accounts
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => fillDemo("admin@shreetraders.in", "Admin@123")}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs transition hover:border-brand-600/40 hover:bg-slate-100">
                  <p className="font-semibold text-slate-800">Admin</p>
                  <p className="truncate text-[11px] text-slate-500">
                    admin@shreetraders.in
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo("sales@shreetraders.in", "Sales@123")}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs transition hover:border-brand-600/40 hover:bg-slate-100">
                  <p className="font-semibold text-slate-800">Sales User</p>
                  <p className="truncate text-[11px] text-slate-500">
                    sales@shreetraders.in
                  </p>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
