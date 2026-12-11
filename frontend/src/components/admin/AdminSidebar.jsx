import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarPlus,
  Boxes,
  BarChart3,
  TicketCheck,
  Users,
  BellRing,
  ArrowLeft,
  ShieldCheck,
  X,
} from 'lucide-react';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Dashboard Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/events', label: 'Event Management', icon: CalendarPlus },
  { to: '/admin/inventory', label: 'Inventory & Logs', icon: Boxes },
  { to: '/admin/analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { to: '/admin/bookings', label: 'Booking Management', icon: TicketCheck },
  { to: '/admin/customers', label: 'Customer Directory', icon: Users },
  { to: '/admin/notifications', label: 'Alerts & Notifications', icon: BellRing },
];

export default function AdminSidebar({ mobileOpen, onClose }) {
  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-indigo-600 text-white shadow-sm'
        : 'text-slate-300 hover:bg-white/10 hover:text-white'
    }`;

  const content = (
    <div className="flex h-full flex-col justify-between overflow-y-auto bg-slate-950 p-4 text-slate-100">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2 pt-1">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold tracking-tight text-white">
                EventSphere BI
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                Admin Intelligence
              </p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              aria-label="Close admin sidebar"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="space-y-1">
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={linkClass}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 pt-4">
        <Link
          to="/events"
          onClick={onClose}
          className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Customer Storefront</span>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 overflow-hidden rounded-3xl border border-slate-800 shadow-lg lg:sticky lg:top-[5.25rem] lg:block lg:h-[calc(100vh-6.5rem)] lg:self-start">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
