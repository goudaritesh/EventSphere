import { Outlet, useLocation } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import Navbar from '../components/Navbar';

export default function MainLayout() {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <main className="w-full flex-1 px-4 py-6 sm:px-6">
        <Outlet />
      </main>
      <footer
        className={`border-t border-slate-200/80 bg-white py-5 text-xs text-slate-500 ${
          isAdminRoute ? 'lg:pl-64' : ''
        }`}
      >
        <div className="flex w-full flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
            <Ticket className="h-4 w-4 text-indigo-600" />
            EventSphere
          </span>
          <span>
            Precision Event Ticketing · Atomic Seat Protection · Instant
            Confirmation
          </span>
        </div>
      </footer>
    </div>
  );
}
