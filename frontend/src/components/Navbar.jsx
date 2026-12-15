import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LayoutDashboard, LogOut, Menu, Plane, Ticket, UserRound, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Logo from './Logo';

const linkClass = ({ isActive }) =>
  `relative px-3 py-2 text-sm font-semibold transition-colors duration-200 ${
    isActive ? 'text-sky-500' : 'hover:text-sky-500'
  }`;

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef(null);

  const overHero = location.pathname === '/';
  const light = overHero && !scrolled && !open;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleLogout = async () => {
    await logout();
    toast.info('You have been signed out.');
    navigate('/');
  };

  const links = [
    { to: '/', label: 'Home' },
    { to: '/flights', label: 'Flights' },
    ...(user ? [{ to: '/bookings', label: 'My Bookings' }] : []),
    ...(isAdmin ? [{ to: '/admin', label: 'Admin' }] : [])
  ];

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        light ? 'bg-transparent' : 'bg-white/90 shadow-soft backdrop-blur-lg'
      }`}
    >
      <nav className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8" style={{ height: 72 }}>
        <Logo light={light} />

        <ul className={`hidden items-center gap-1 lg:flex ${light ? 'text-slate-100' : 'text-slate-600'}`}>
          {links.map((l) => (
            <li key={l.to + l.label}>
              <NavLink to={l.to} end={l.to === '/'} className={linkClass}>
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className={`flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-sm font-semibold transition ${
                  light
                    ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                    : 'border-slate-200 bg-white text-navy-900 hover:bg-slate-50'
                }`}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-navy-700 text-xs font-bold text-white">
                  {user.name?.split(' ').map((p) => p[0]).slice(0, 2).join('')}
                </span>
                <span className="hidden sm:inline">{user.name.split(' ')[0]}</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-100 bg-white py-2 shadow-card">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="truncate text-sm font-bold text-navy-900">{user.name}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                  <MenuItem to="/profile" icon={<UserRound className="h-4 w-4" />} label="My profile" onClick={() => setMenuOpen(false)} />
                  <MenuItem to="/bookings" icon={<Ticket className="h-4 w-4" />} label="My bookings" onClick={() => setMenuOpen(false)} />
                  {isAdmin && (
                    <MenuItem to="/admin" icon={<LayoutDashboard className="h-4 w-4" />} label="Admin dashboard" onClick={() => setMenuOpen(false)} />
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  light ? 'text-white hover:bg-white/10' : 'text-navy-900 hover:bg-slate-100'
                }`}
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-sky-500 px-5 py-2 text-sm font-bold text-white shadow-soft transition hover:bg-sky-600 hover:shadow-md"
              >
                Create account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`rounded-lg p-2 lg:hidden ${light ? 'text-white' : 'text-navy-900'}`}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-slate-100 bg-white px-4 pb-4 pt-2 shadow-card lg:hidden">
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.to + l.label}>
                <NavLink
                  to={l.to}
                  end={l.to === '/'}
                  className={({ isActive }) =>
                    `block rounded-xl px-4 py-3 text-sm font-semibold ${
                      isActive ? 'bg-sky-50 text-sky-600' : 'text-slate-700 hover:bg-slate-50'
                    }`
                  }
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
            {user ? (
              <>
                <li>
                  <Link to="/profile" className="block rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                    My profile
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </li>
              </>
            ) : (
              <li className="mt-2 flex gap-3">
                <Link to="/login" className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-bold text-navy-900">
                  Sign in
                </Link>
                <Link to="/register" className="flex-1 rounded-xl bg-sky-500 px-4 py-3 text-center text-sm font-bold text-white">
                  Create account
                </Link>
              </li>
            )}
          </ul>
        </div>
      )}
    </header>
  );
}

function MenuItem({ to, icon, label, onClick }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-sky-50 hover:text-sky-600"
    >
      {icon} {label}
    </Link>
  );
}
