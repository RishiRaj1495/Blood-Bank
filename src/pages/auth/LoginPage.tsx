import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { ApiError } from "../../lib/api";
import toast from "react-hot-toast";

export default function LoginPage() {
  const { login }    = useAuth();
  const navigate     = useNavigate();
  const location     = useLocation();
  const from         = (location.state as { from?: { pathname: string } })?.from?.pathname || null;

  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [errors, setErrors]     = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);
    try {
      await login(email, password);
      toast.success("Welcome back!");
      if (from) {
        navigate(from, { replace: true });
      } else {
        // Will redirect to correct dashboard via ProtectedRoute
        navigate("/donor", { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.data.errors) {
          setErrors(err.data.errors as Record<string, string>);
        } else {
          toast.error(err.message);
        }
      } else {
        toast.error("Login failed");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4 pt-20">
      <div className="w-full max-w-md">
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-red-950 rounded-2xl mb-4">
              <svg viewBox="0 0 24 24" className="w-8 h-8 fill-red-500">
                <path d="M12 2C12 2 4 9.5 4 14a8 8 0 0016 0C20 9.5 12 2 12 2z" />
              </svg>
            </div>
            <h1 className="text-2xl font-black text-white">Welcome back</h1>
            <p className="text-neutral-500 text-sm mt-1">Sign in to your account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-transparent placeholder:text-neutral-600 transition"
                placeholder="you@example.com"
                required
              />
              {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-transparent placeholder:text-neutral-600 transition"
                placeholder="••••••••"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed text-white py-2.5 rounded-xl font-semibold text-sm transition-colors"
            >
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>

          <p className="text-center text-sm text-neutral-500 mt-6">
            Don't have an account?{" "}
            <Link to="/register" className="text-red-400 hover:text-red-300 font-medium">
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
