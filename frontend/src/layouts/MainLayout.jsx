import { Outlet } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import Navbar from '../components/Navbar';

export default function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-slate-50 via-slate-50 to-indigo-50/30 text-slate-900">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200/80 bg-white/80 py-6 text-sm text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <Ticket className="h-4 w-4 text-indigo-600" />
            <span>EventSphere</span>
          </div>
          <p>Discover live experiences. Book instantly with guaranteed seats.</p>
        </div>
      </footer>
    </div>
  );
}
