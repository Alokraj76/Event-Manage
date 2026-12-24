
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function PublicNavbar() {
  const { user, isAdmin } = useAuth();

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">

        <Link to="/" className="flex items-center gap-2.5">

          {/* Orbit Logo */}
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-cyan-500 shadow-glow">
            <svg
              viewBox="0 0 40 40"
              className="h-8 w-8"
              fill="none"
            >
              <circle
                cx="20"
                cy="20"
                r="10"
                stroke="white"
                strokeWidth="3"
              />
              <ellipse
                cx="20"
                cy="20"
                rx="17"
                ry="6.5"
                transform="rotate(-30 20 20)"
                stroke="#A7F3D0"
                strokeWidth="2.5"
              />
              <circle cx="31" cy="10" r="2" fill="white" />
            </svg>
          </div>

          {/* Brand Name */}
          <div className="flex items-center gap-2.5">
            <span className="font-display text-xl font-bold text-white">
              Orbit
            </span>

            <span className="hidden rounded-full border border-brand-500/30 bg-brand-500/20 px-2.5 py-1 text-xs font-medium text-brand-300 sm:inline">
              Event Intelligence
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          <a href="#features" className="text-sm text-slate-400 transition hover:text-white">
            Features
          </a>

          <a href="#events" className="text-sm text-slate-400 transition hover:text-white">
            Events
          </a>

          <a href="#ai" className="text-sm text-slate-400 transition hover:text-white">
            AI Engine
          </a>
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <Link
              to={isAdmin ? '/admin' : '/user'}
              className="btn-primary text-sm"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden text-sm text-slate-300 hover:text-white sm:block"
              >
                Sign In
              </Link>

              <Link to="/register" className="btn-primary text-sm">
                Get Started
              </Link>
            </>
          )}
        </div>

      </div>
    </header>
  );
}
