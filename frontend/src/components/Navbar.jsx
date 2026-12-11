import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Ticket,
  LogOut,
  ShieldCheck,
  CalendarDays,
  BookmarkCheck,
  Bell,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { formatDateTime } from '../utils/formatters';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    try {
      const response = await api.get('/notifications/me');
      setNotifications(response?.data?.notifications || []);
      setUnreadCount(response?.data?.unreadCount || 0);
    } catch {
      // Best-effort notification fetch; never block navigation
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleToggleNotifications = async () => {
    const nextOpen = !notifOpen;
    setNotifOpen(nextOpen);

    if (nextOpen) {
      await fetchNotifications();
      if (unreadCount > 0 && typeof api.patch === 'function') {
        try {
          await api.patch('/notifications/me/read');
          setUnreadCount(0);
          setNotifications((prev) =>
            prev.map((item) => ({ ...item, isRead: true }))
          );
        } catch {
          // Ignore mark-read errors cleanly
        }
      }
    }
  };

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    setNotifOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-slate-900 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            to="/events"
            className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <Ticket className="h-4.5 w-4.5" />
            </span>
            <span>EventSphere</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {user && (
              <>
                <NavLink to="/events" className={navLinkClass}>
                  <CalendarDays className="h-4 w-4" />
                  <span>Upcoming Events</span>
                </NavLink>
                <NavLink to="/my-bookings" className={navLinkClass}>
                  <BookmarkCheck className="h-4 w-4" />
                  <span>My Bookings</span>
                </NavLink>
              </>
            )}
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="h-4 w-4" />
                <span>Admin Dashboard</span>
              </NavLink>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <div className="relative">
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={handleToggleNotifications}
                  className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-50">
                    <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                        Notifications
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {notifications.length} total
                      </span>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-500">
                        No notifications yet.
                      </p>
                    ) : (
                      <ul className="max-h-64 space-y-2 overflow-y-auto">
                        {notifications.map((item) => (
                          <li
                            key={item._id}
                            className={`rounded-xl border p-2.5 text-xs ${
                              item.isRead
                                ? 'border-slate-100 bg-slate-50/70'
                                : 'border-indigo-100 bg-indigo-50/60'
                            }`}
                          >
                            <p className="font-bold text-slate-900">
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-slate-600">
                              {item.message}
                            </p>
                            {item.createdAt && (
                              <p className="mt-1 text-[10px] text-slate-400">
                                {formatDateTime(item.createdAt)}
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-3.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                  {initials}
                </span>
                <div className="leading-tight">
                  <p className="text-xs font-bold text-slate-900">{user.name}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600">
                    {user.role}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                Register
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 md:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {user && (
              <>
                <NavLink
                  to="/events"
                  onClick={() => setMenuOpen(false)}
                  className={navLinkClass}
                >
                  <CalendarDays className="h-4 w-4" />
                  <span>Upcoming Events</span>
                </NavLink>
                <NavLink
                  to="/my-bookings"
                  onClick={() => setMenuOpen(false)}
                  className={navLinkClass}
                >
                  <BookmarkCheck className="h-4 w-4" />
                  <span>My Bookings</span>
                </NavLink>
              </>
            )}
            {user?.role === 'admin' && (
              <NavLink
                to="/admin"
                onClick={() => setMenuOpen(false)}
                className={navLinkClass}
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Admin Dashboard</span>
              </NavLink>
            )}
          </nav>

          <div className="mt-3 border-t border-slate-100 pt-3">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
              >
                <span>Logout ({user.name})</span>
                <LogOut className="h-4 w-4" />
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-center text-sm font-semibold text-slate-700"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg bg-indigo-600 px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
