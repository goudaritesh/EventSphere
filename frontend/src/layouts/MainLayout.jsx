import { useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Sparkles, Ticket } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { user } = useAuth();

  return (
    <div className="relative min-h-screen flex flex-col md:flex-row bg-[#09080F] text-slate-100 overflow-x-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-40 left-1/4 h-96 w-96 rounded-full bg-violet-600/20 blur-[140px] animate-pulse-glow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 right-1/5 h-96 w-96 rounded-full bg-fuchsia-600/15 blur-[150px] animate-pulse-glow"
      />

      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
      />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <div className="hidden md:flex items-center justify-between border-b border-white/10 bg-[#0D0B16]/60 px-8 py-4 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live • Instant Booking
            </span>
            <span className="text-xs text-slate-400">
              {user
                ? `Welcome back, ${user.name}`
                : 'Explore live concerts, conferences & sports'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {!user && (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm shadow-violet-600/30 transition hover:from-violet-500 hover:to-fuchsia-500"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>

        <footer className="border-t border-white/10 bg-[#0D0B16]/50 px-6 py-4 text-xs text-slate-500">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-300">
              <Ticket className="h-3.5 w-3.5 text-violet-400" />
              EventSphere
            </span>
            <span>Atomic Seat Protection · Instant Passes</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
