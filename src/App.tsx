import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Navbar from "./components/layout/Navbar";
import ProtectedRoute from "./components/shared/ProtectedRoute";

// Pages
import HomePage           from "./pages/HomePage";
import LoginPage          from "./pages/auth/LoginPage";
import RegisterPage       from "./pages/auth/RegisterPage";
import VerifyEmailPage    from "./pages/auth/VerifyEmailPage";
import AboutPage          from "./pages/AboutPage";
import SearchBloodPage    from "./pages/SearchBloodPage";
import DonorDashboard     from "./pages/donor/DonorDashboard";
import RecipientDashboard from "./pages/recipient/RecipientDashboard";
import AdminDashboard     from "./pages/admin/AdminDashboard";
import NotFoundPage       from "./pages/NotFoundPage";

// Role-aware smart redirect for /dashboard
function DashboardRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user)   return <Navigate to="/login" replace />;
  if (user.role === "ADMIN")     return <Navigate to="/admin"     replace />;
  if (user.role === "RECIPIENT") return <Navigate to="/recipient" replace />;
  return <Navigate to="/donor" replace />;
}

function AppRoutes() {
  return (
    <>
      <Navbar />
      <Routes>
        {/* Public */}
        <Route path="/"              element={<HomePage />} />
        <Route path="/about"         element={<AboutPage />} />
        <Route path="/search"        element={<SearchBloodPage />} />
        <Route path="/login"         element={<LoginPage />} />
        <Route path="/register"      element={<RegisterPage />} />
        <Route path="/verify-email"  element={<VerifyEmailPage />} />
        <Route path="/dashboard"     element={<DashboardRedirect />} />

        {/* Donor */}
        <Route
          path="/donor"
          element={
            <ProtectedRoute roles={["DONOR"]}>
              <DonorDashboard />
            </ProtectedRoute>
          }
        />

        {/* Recipient */}
        <Route
          path="/recipient"
          element={
            <ProtectedRoute roles={["RECIPIENT"]}>
              <RecipientDashboard />
            </ProtectedRoute>
          }
        />

        {/* Admin */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={["ADMIN"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "#171717",
              color: "#e5e5e5",
              border: "1px solid #404040",
              borderRadius: "12px",
              fontSize: "14px",
            },
            success: { iconTheme: { primary: "#10b981", secondary: "#171717" } },
            error:   { iconTheme: { primary: "#ef4444", secondary: "#171717" } },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}
