import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("No verification token found.");
      return;
    }
    fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.message) {
          setStatus("success");
          setMessage(data.message);
        } else {
          setStatus("error");
          setMessage(data.error || "Verification failed");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Network error. Please try again.");
      });
  }, [token]);

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4 pt-20">
      <div className="max-w-md w-full bg-neutral-900 border border-neutral-800 rounded-2xl p-10 text-center">
        {status === "loading" && (
          <>
            <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-neutral-400">Verifying your email…</p>
          </>
        )}
        {status === "success" && (
          <>
            <div className="text-5xl mb-4">✅</div>
            <h2 className="text-xl font-bold text-white mb-2">Email verified!</h2>
            <p className="text-neutral-400 mb-6">{message}</p>
            <Link to="/login" className="bg-red-600 hover:bg-red-500 text-white px-6 py-2.5 rounded-full font-medium transition-colors">
              Go to Login
            </Link>
          </>
        )}
        {status === "error" && (
          <>
            <div className="text-5xl mb-4">❌</div>
            <h2 className="text-xl font-bold text-white mb-2">Verification failed</h2>
            <p className="text-neutral-400 mb-6">{message}</p>
            <Link to="/register" className="bg-neutral-800 hover:bg-neutral-700 text-white px-6 py-2.5 rounded-full font-medium transition-colors">
              Try Again
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
