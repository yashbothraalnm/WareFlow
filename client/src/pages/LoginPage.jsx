import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err?.response?.data?.message || "Invalid email or password");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream-100 px-4">
      <div className="w-full max-w-sm animate-slideUp">
        <div className="mb-8 flex flex-col items-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500 font-display text-lg font-bold text-cream-50 shadow-soft">
            FW
          </div>
          <h1 className="font-display text-xl font-semibold text-ink-900">Welcome back</h1>
          <p className="mt-1 text-sm text-ink-400">Sign in to manage your shops' stock</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-brand-100 bg-cream-50 p-6 shadow-soft">
          {error && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-600">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-brand-200 bg-cream-50 px-3 py-2 text-sm text-ink-900 transition-colors focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-600">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-brand-200 bg-cream-50 px-3 py-2 text-sm text-ink-900 transition-colors focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-brand-500 py-2.5 text-sm font-medium text-cream-50 shadow-soft transition-all hover:bg-brand-600 hover:shadow-lifted disabled:opacity-60"
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>

          <p className="text-center text-xs text-ink-400">
            New here?{" "}
            <Link to="/register" className="font-medium text-brand-600 hover:underline">
              Create your account
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
