import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

const DROPLET = (
  <svg viewBox="0 0 24 24" className="w-7 h-7 fill-red-500" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2C12 2 4 9.5 4 14a8 8 0 0016 0C20 9.5 12 2 12 2z" />
  </svg>
);

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate         = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out");
    navigate("/");
  };

  const dashPath =
    user?.role === "ADMIN"     ? "/admin"
    : user?.role === "RECIPIENT" ? "/recipient"
    : user?.role === "DONOR"     ? "/donor"
    : null;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? "text-red-400" : "text-neutral-400 hover:text-neutral-100"
    }`;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl bg-neutral-950/80 border-b border-neutral-800/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          {DROPLET}
          <span className="font-black text-white tracking-tight text-lg leading-none">
            Blood<span className="text-red-500">Bank</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6">
          <NavLink to="/search" className={navLinkClass}>Search Blood</NavLink>
          <NavLink to="/about" className={navLinkClass}>About</NavLink>
          {user && dashPath && (
            <NavLink to={dashPath} className={navLinkClass}>Dashboard</NavLink>
          )}
        </nav>

        {/* Auth Actions */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-neutral-400">
                {user.fullName || user.email}
              </span>
              <button
                onClick={handleLogout}
                className="text-sm text-neutral-400 hover:text-red-400 transition-colors"
              >
                Logout
              </button>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm text-neutral-400 hover:text-neutral-100 transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="text-sm bg-red-600 hover:bg-red-500 text-white px-4 py-1.5 rounded-full font-medium transition-colors"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden text-neutral-400 p-1"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {menuOpen
              ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            }
          </svg>
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden bg-neutral-950 border-t border-neutral-800 px-4 py-4 flex flex-col gap-4">
          <NavLink to="/search" className={navLinkClass} onClick={() => setMenuOpen(false)}>Search Blood</NavLink>
          <NavLink to="/about" className={navLinkClass} onClick={() => setMenuOpen(false)}>About</NavLink>
          {user && dashPath && (
            <NavLink to={dashPath} className={navLinkClass} onClick={() => setMenuOpen(false)}>Dashboard</NavLink>
          )}
          {user ? (
            <button onClick={handleLogout} className="text-left text-sm text-red-400">Logout</button>
          ) : (
            <>
              <NavLink to="/login" className={navLinkClass} onClick={() => setMenuOpen(false)}>Login</NavLink>
              <NavLink to="/register" className={navLinkClass} onClick={() => setMenuOpen(false)}>Register</NavLink>
            </>
          )}
        </div>
      )}
    </header>
  );
}
