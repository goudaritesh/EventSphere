import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Ticket,
  LogOut,
  ShieldCheck,
  CalendarDays,
  BookmarkCheck,
  ChevronsLeft,
  ChevronsRight,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ collapsed, onToggleCollapse }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
      isActive
        ? 'border-l-2 border-violet-400 bg-gradient-to-r from-violet-600/25 via-fuchsia-600/10 to-transparent text-white shadow-[0_0_24px_rgba(139,92,246,0.18)]'
        : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-100'
    }`;

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'ES';

  const navItems = (
    <>
      <NavLink
        to="/events"
        onClick={() => setMobileOpen(false)}
        className={navLinkClass}
      >
        <CalendarDays className="h-4 w-4 shrink-0" />
        {!collapsed && <span>Upcoming Events</span>}
      </NavLink>
      {user && (
        <NavLink
          to="/my-bookings"
          onClick={() => setMobileOpen(false)}
          className={navLinkClass}
        >
          <BookmarkCheck className="h-4 w-4 shrink-0" />
          {!collapsed && <span>My Bookings</span>}
        </NavLink>
      )}
      {user?.role === 'admin' && (
        <NavLink
          to="/admin"
          onClick={() => setMobileOpen(false)}
          className={navLinkClass}
        >
          <ShieldCheck className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Admin Dashboard</span>}
        </NavLink>
      )}
    </>
  );

  return (
    <>
      <aside
        className={`hidden md:flex md:flex-col md:justify-between border-r border-white/10 bg-[#0D0B16]/95 backdrop-blur-xl transition-all duration-300 ${
          collapsed ? 'md:w-20' : 'md:w-64'
        }`}
      >
        <div className="space-y-6 p-4">
          <div className="flex items-center justify-between px-1 pt-1">
            <Link
              to="/events"
              className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-white"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-indigo-600 text-white shadow-lg shadow-violet-600/30">
                <Ticket className="h-5 w-5" />
              </span>
              {!collapsed && <span>EventSphere</span>}
            </Link>
          </div>

          <div className="space-y-2">
            {!collapsed && (
              <p className="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                General
              </p>
            )}
            <nav className="space-y-1">{navItems}</nav>
          </div>
        </div>

        <div className="space-y-3 border-t border-white/10 p-4">
          {!collapsed && (
            <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-600/15 via-fuchsia-600/10 to-transparent p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-violet-200">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                <span>Live Booking Engine</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                Atomic seat protection with instant confirmation & passes.
              </p>
            </div>
          )}

          {user ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600 text-xs font-bold text-white">
                  {initials}
                </span>
                {!collapsed && (
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white">
                      {user.name}
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-400">
                      {user.role}
                    </p>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                {!collapsed && <span>Logout</span>}
              </button>
            </div>
          ) : (
            !collapsed && (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-center text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-2 text-center text-xs font-bold text-white shadow-sm shadow-violet-600/30 hover:from-violet-500 hover:to-fuchsia-500"
                >
                  Register
                </Link>
              </div>
            )
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Toggle sidebar"
            className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-white/[0.05] hover:text-white"
          >
            {collapsed ? (
              <ChevronsRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronsLeft className="h-4 w-4" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-[#0D0B16]/90 px-4 py-3 backdrop-blur-xl md:hidden">
        <Link
          to="/events"
          className="flex items-center gap-2 text-lg font-extrabold text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white">
            <Ticket className="h-4 w-4" />
          </span>
          <span>EventSphere</span>
        </Link>
        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-xl border border-white/10 bg-white/[0.05] p-2 text-slate-200"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {mobileOpen && (
        <div className="border-b border-white/10 bg-[#0D0B16] px-4 py-4 md:hidden">
          <nav className="space-y-1">{navItems}</nav>
          <div className="mt-3 border-t border-white/10 pt-3">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full rounded-xl border border-white/10 px-3 py-2 text-left text-sm font-semibold text-rose-300"
              >
                Logout ({user.name})
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-white/10 px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-2 text-center text-sm font-bold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
