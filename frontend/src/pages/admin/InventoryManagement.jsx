import { useCallback, useEffect, useState } from 'react';
import { Boxes, CheckCircle2, AlertTriangle, XCircle, Search } from 'lucide-react';
import { adminService } from '../../services/adminService';
import StatCard from '../../components/admin/StatCard';
import InventoryAlert from '../../components/admin/InventoryAlert';
import InventoryTable from '../../components/admin/InventoryTable';
import AlertBanner from '../../components/AlertBanner';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatDateTime } from '../../utils/formatters';

const CATEGORIES = [
  'Concert',
  'Conference',
  'Sports',
  'Theatre',
  'Technology',
  'Other',
];

export default function InventoryManagement() {
  const [filters, setFilters] = useState({ q: '', category: '', status: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({
    summary: {},
    items: [],
    pagination: { page: 1, totalPages: 1 },
    logs: [],
  });
  const [alerts, setAlerts] = useState({ lowStockEvents: [], soldOutEvents: [] });
  const [loading, setLoading] = useState(true);
  const [loadingId, setLoadingId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [invData, alertData] = await Promise.all([
        adminService.getInventory({ ...filters, page, limit: 15 }),
        adminService.getInventoryAlerts(),
      ]);
      setData(invData);
      setAlerts(alertData);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load inventory report.'));
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const handleReplenish = async (eventId, seats) => {
    setLoadingId(eventId);
    setError('');
    setSuccess('');
    try {
      await adminService.addSeats(eventId, seats);
      setSuccess(`Added ${seats} seat(s) and recorded inventory log.`);
      await loadInventory();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to replenish seats.'));
    } finally {
      setLoadingId('');
    }
  };

  const summary = data.summary || {};

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-slate-900 bg-craft-grid px-6 py-7 text-white shadow-lg sm:px-8">
        <span className="inline-flex items-center rounded-md bg-indigo-500/20 px-2.5 py-1 text-xs font-bold text-indigo-200 ring-1 ring-inset ring-indigo-400/30">
          Smart Ticket Inventory
        </span>
        <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
          Inventory &amp; Stock Logs
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Track live capacity, confirmed sales, low-stock alerts (≤10% or ≤10 seats), and replenishment logs.
        </p>
      </div>

      <AlertBanner variant="success" message={success} />
      <AlertBanner variant="error" message={error} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Capacity"
          value={(summary.totalCapacity || 0).toLocaleString('en-IN')}
          subtitle="Available + confirmed sold"
          icon={Boxes}
          accentClass="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          title="Available Seats"
          value={(summary.totalAvailableSeats || 0).toLocaleString('en-IN')}
          subtitle={`${summary.totalSoldTickets || 0} confirmed sold`}
          icon={CheckCircle2}
          accentClass="bg-emerald-50 text-emerald-700"
        />
        <StatCard
          title="Low Stock Events"
          value={summary.lowStockCount || 0}
          subtitle="Below threshold"
          icon={AlertTriangle}
          accentClass="bg-amber-50 text-amber-700"
        />
        <StatCard
          title="Sold Out Events"
          value={summary.soldOutCount || 0}
          subtitle="Zero seats left"
          icon={XCircle}
          accentClass="bg-rose-50 text-rose-600"
        />
      </div>

      <InventoryAlert
        lowStockEvents={alerts.lowStockEvents}
        soldOutEvents={alerts.soldOutEvents}
      />

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search event, code, or venue..."
              aria-label="Search inventory"
              value={filters.q}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, q: e.target.value }));
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter inventory category"
              value={filters.category}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, category: e.target.value }));
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter inventory availability"
              value={filters.status}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, status: e.target.value }));
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="">All Statuses</option>
              <option value="available">Available</option>
              <option value="low_stock">Low Stock</option>
              <option value="sold_out">Sold Out</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading inventory...
          </div>
        ) : (
          <InventoryTable
            items={data.items}
            loadingId={loadingId}
            onReplenish={handleReplenish}
          />
        )}

        {data.pagination?.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3 text-xs font-semibold text-slate-600">
            <span>
              Page {data.pagination.page} of {data.pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-extrabold text-slate-900">
            Inventory Movement History
          </h2>
          <p className="text-xs text-slate-500">
            Audit trail of seat replenishments recorded by administrators.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Event
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Action
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Change
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Seats (Before → After)
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Admin
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Timestamp
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data.logs || []).length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-xs text-slate-500"
                  >
                    No inventory movement logs recorded yet.
                  </td>
                </tr>
              ) : (
                data.logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {log.event?.name || 'Event'} (#{log.event?.eventCode || '—'})
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-700 tabular-nums">
                      +{log.quantity}
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-slate-700">
                      {log.previousAvailableSeats} →{' '}
                      <strong className="text-slate-900">
                        {log.newAvailableSeats}
                      </strong>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {log.admin?.name || 'Admin'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(log.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
