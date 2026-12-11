import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import AdminSidebar from './AdminSidebar';

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex w-full flex-col gap-5 lg:min-h-[calc(100vh-8.5rem)] lg:flex-row">
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm lg:hidden">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            EventSphere Admin
          </p>
          <p className="text-sm font-extrabold text-slate-900">
            Operations &amp; BI Console
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700"
        >
          <Menu className="h-4 w-4" />
          <span>Admin Menu</span>
        </button>
      </div>

      <AdminSidebar
        mobileOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="min-w-0 flex-1 lg:pl-64">
        <Outlet />
      </div>
    </div>
  );
}
