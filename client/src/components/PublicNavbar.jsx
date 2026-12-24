import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';

export default function PublicNavbar() {
  const { user, isAdmin } = useAuth();

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">

        <Link
          to="/"
          aria-label="Orbit home"
          className="flex items-center"
        >
          <BrandLogo
            size="navbar"
            descriptor="Event Intelligence"
            showBadge
          />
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
            <Link to={isAdmin ? '/admin' : '/user'} className="btn-primary text-sm">
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="hidden text-sm text-slate-300 hover:text-white sm:block">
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
