import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const STATS = [
  { value: "10,000+", label: "Lives saved" },
  { value: "50,000+", label: "Donations recorded" },
  { value: "8",       label: "Blood types managed" },
  { value: "24/7",    label: "System availability" },
];

const STEPS = [
  { icon: "📋", title: "Register", desc: "Create your account and select your role as donor or recipient." },
  { icon: "🩸", title: "Donate",   desc: "Record your donation. Our admin team verifies and updates inventory." },
  { icon: "🔍", title: "Search",   desc: "Recipients can search for available blood groups in real time." },
  { icon: "✅", title: "Receive",  desc: "Submit a blood request and get matched with donors near you." },
];

export default function HomePage() {
  const { user } = useAuth();

  const ctaPath =
    user?.role === "ADMIN"     ? "/admin"
    : user?.role === "RECIPIENT" ? "/recipient"
    : user?.role === "DONOR"     ? "/donor"
    : "/register";

  return (
    <div className="min-h-screen bg-neutral-950 text-white">
      {/* ── Hero ── */}
      <section className="relative overflow-hidden pt-32 pb-24 px-4">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-red-700/10 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-red-950/60 border border-red-800/50 rounded-full px-4 py-1.5 text-red-300 text-sm mb-8">
            <span className="w-1.5 h-1.5 bg-red-400 rounded-full animate-pulse" />
            Every drop counts
          </div>

          <h1 className="text-5xl sm:text-7xl font-black tracking-tight leading-none mb-6">
            <span className="text-white">Give the gift</span>
            <br />
            <span className="text-red-500">of life.</span>
          </h1>

          <p className="text-xl text-neutral-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            A modern platform connecting blood donors with recipients.
            Track donations, manage inventory, and save lives — all in one place.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to={ctaPath}
              className="bg-red-600 hover:bg-red-500 text-white px-8 py-3.5 rounded-full font-semibold text-lg transition-all hover:scale-105 shadow-lg shadow-red-900/40"
            >
              {user ? "Go to Dashboard" : "Get Started"}
            </Link>
            <Link
              to="/search"
              className="bg-neutral-800 hover:bg-neutral-700 text-white px-8 py-3.5 rounded-full font-semibold text-lg transition-all hover:scale-105"
            >
              Search Blood
            </Link>
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="py-16 px-4 border-y border-neutral-800/50">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <div className="text-4xl font-black text-red-400 mb-1">{s.value}</div>
              <div className="text-sm text-neutral-500 uppercase tracking-widest">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="py-24 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">How it works</h2>
            <p className="text-neutral-500">Simple steps to make a difference</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((step, i) => (
              <div key={i} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 hover:border-red-800/50 transition-colors">
                <div className="text-4xl mb-4">{step.icon}</div>
                <h3 className="font-bold text-white mb-2">{step.title}</h3>
                <p className="text-neutral-500 text-sm leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="py-16 px-4">
        <div className="max-w-3xl mx-auto bg-gradient-to-br from-red-950 to-neutral-900 border border-red-800/40 rounded-3xl p-10 text-center">
          <h2 className="text-3xl font-black text-white mb-4">Ready to save a life?</h2>
          <p className="text-neutral-400 mb-8">Join thousands of donors and recipients on our platform.</p>
          {!user && (
            <Link
              to="/register"
              className="bg-red-600 hover:bg-red-500 text-white px-8 py-3 rounded-full font-semibold transition-all hover:scale-105"
            >
              Create Free Account
            </Link>
          )}
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-neutral-800 py-8 px-4 text-center text-neutral-600 text-sm">
        © {new Date().getFullYear()} BloodBank — Built with ❤️ by Rishi Raj
      </footer>
    </div>
  );
}
