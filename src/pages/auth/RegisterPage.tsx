import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authApi, ApiError } from "../../lib/api";
import { BLOOD_GROUPS, BLOOD_GROUP_LABELS } from "../../types";
import toast from "react-hot-toast";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: "", email: "", password: "", confirmPassword: "",
    role: "DONOR", bloodGroup: "", phone: "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors]   = useState<Record<string, string>>({});

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (form.password !== form.confirmPassword) {
      setErrors({ confirmPassword: "Passwords do not match" });
      return;
    }

    setLoading(true);
    try {
      await authApi.register({
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        role: form.role,
        bloodGroup: form.bloodGroup,
        phone: form.phone,
      });
      toast.success("Account created! Check your email to verify.");
      navigate("/login");
    } catch (err) {
      if (err instanceof ApiError && err.data.errors) {
        setErrors(err.data.errors as Record<string, string>);
      } else if (err instanceof ApiError) {
        toast.error(err.message);
      } else {
        toast.error("Registration failed");
      }
    } finally {
      setLoading(false);
    }
  };

  const Field = ({
    label, name, type = "text", placeholder,
  }: { label: string; name: string; type?: string; placeholder?: string }) => (
    <div>
      <label className="block text-sm font-medium text-neutral-300 mb-1.5">{label}</label>
      <input
        type={type}
        value={(form as Record<string, string>)[name]}
        onChange={set(name)}
        placeholder={placeholder}
        className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-transparent placeholder:text-neutral-600 transition"
      />
      {errors[name] && <p className="text-red-400 text-xs mt-1">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4 py-28">
      <div className="w-full max-w-lg">
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-red-950 rounded-2xl mb-4">
              <svg viewBox="0 0 24 24" className="w-8 h-8 fill-red-500">
                <path d="M12 2C12 2 4 9.5 4 14a8 8 0 0016 0C20 9.5 12 2 12 2z" />
              </svg>
            </div>
            <h1 className="text-2xl font-black text-white">Create account</h1>
            <p className="text-neutral-500 text-sm mt-1">Join the BloodBank community</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Field label="Full Name" name="fullName" placeholder="Rishi Raj" />
              </div>
              <div className="col-span-2">
                <Field label="Email" name="email" type="email" placeholder="you@example.com" />
              </div>
              <Field label="Password" name="password" type="password" placeholder="Min 8 characters" />
              <Field label="Confirm Password" name="confirmPassword" type="password" placeholder="Repeat password" />
            </div>

            {/* Role */}
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1.5">I want to…</label>
              <div className="grid grid-cols-2 gap-3">
                {["DONOR", "RECIPIENT"].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, role: r }))}
                    className={`py-2.5 rounded-xl text-sm font-medium border transition-all ${
                      form.role === r
                        ? "bg-red-600 border-red-500 text-white"
                        : "bg-neutral-800 border-neutral-700 text-neutral-400 hover:border-neutral-600"
                    }`}
                  >
                    {r === "DONOR" ? "💉 Donate Blood" : "🩺 Request Blood"}
                  </button>
                ))}
              </div>
            </div>

            {/* Blood Group */}
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1.5">Blood Group</label>
              <select
                value={form.bloodGroup}
                onChange={set("bloodGroup")}
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-transparent transition"
              >
                <option value="">Select blood group</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>{BLOOD_GROUP_LABELS[bg]}</option>
                ))}
              </select>
            </div>

            <Field label="Phone (optional)" name="phone" type="tel" placeholder="+91 98765 43210" />

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed text-white py-2.5 rounded-xl font-semibold text-sm transition-colors mt-2"
            >
              {loading ? "Creating account…" : "Create Account"}
            </button>
          </form>

          <p className="text-center text-sm text-neutral-500 mt-6">
            Already have an account?{" "}
            <Link to="/login" className="text-red-400 hover:text-red-300 font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
