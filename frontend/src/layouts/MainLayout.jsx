import { Outlet } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import Navbar from '../components/Navbar';

export default function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200/80 bg-white py-6 text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6 lg:px-8">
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
