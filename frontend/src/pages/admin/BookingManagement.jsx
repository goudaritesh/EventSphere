import { useCallback, useEffect, useState } from 'react';
import { Search, Eye, X } from 'lucide-react';
import { adminService } from '../../services/adminService';
import AlertBanner from '../../components/AlertBanner';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export default function BookingManagement() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({
    summary: {},
    bookings: [],
    pagination: { page: 1, totalPages: 1 },
  });
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getBookings({ q, status, page, limit: 15 });
      setData(res);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load bookings.'));
    } finally {
      setLoading(false);
    }
  }, [q, status, page]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-slate-900 bg-craft-grid px-6 py-7 text-white shadow-lg sm:px-8">
        <span className="inline-flex items-center rounded-md bg-indigo-500/20 px-2.5 py-1 text-xs font-bold text-indigo-200 ring-1 ring-inset ring-indigo-400/30">
          Immediate Confirmation Ledger
        </span>
        <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
          Booking Management
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Search customer bookings by ID, event, or email and audit booking-time pricing snapshots.
        </p>
      </div>

      <AlertBanner variant="error" message={error} />

      <div className="flex flex-wrap gap-3 text-xs font-bold">
        <span className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-700 shadow-sm">
          Confirmed Revenue:{' '}
          <strong className="text-emerald-700">
            {formatCurrency(data.summary?.totalRevenue)}
          </strong>
        </span>
        <span className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-700 shadow-sm">
          Confirmed Tickets:{' '}
          <strong className="text-indigo-700">
            {data.summary?.ticketsSold || 0}
          </strong>
        </span>
        <span className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-700 shadow-sm">
          Cancelled Bookings:{' '}
          <strong className="text-rose-700">
            {data.summary?.cancelledBookings || 0}
          </strong>
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search booking ID, event, or customer..."
              aria-label="Search bookings"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div className="flex gap-1.5">
            {['all', 'confirmed', 'cancelled'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setStatus(s);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition ${
                  status === s
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Booking ID
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Customer
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Event
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Tickets
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Total
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-bold uppercase text-slate-500">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                    Loading bookings...
                  </td>
                </tr>
              ) : (data.bookings || []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                    No matching bookings found.
                  </td>
                </tr>
              ) : (
                data.bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {b._id.slice(-8)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{b.user?.name || 'Customer'}</p>
                      <p className="text-xs text-slate-500">{b.user?.email || ''}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{b.event?.name || 'Event'}</p>
                      <p className="text-xs text-slate-500">#{b.event?.eventCode || '—'}</p>
                    </td>
                    <td className="px-4 py-3 tabular-nums font-semibold">{b.tickets}</td>
                    <td className="px-4 py-3 tabular-nums font-bold text-slate-900">
                      {formatCurrency(b.totalPrice)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          b.status === 'confirmed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedBooking(b)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-slate-900">
                Booking Details
              </h2>
              <button
                type="button"
                aria-label="Close booking details"
                onClick={() => setSelectedBooking(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs text-slate-600">
              <p>
                <strong>Booking ID:</strong>{' '}
                <span className="font-mono">{selectedBooking._id}</span>
              </p>
              <p>
                <strong>Customer:</strong> {selectedBooking.user?.name} ({selectedBooking.user?.email})
              </p>
              <p>
                <strong>Event:</strong> {selectedBooking.event?.name} (#{selectedBooking.event?.eventCode})
              </p>
              <p>
                <strong>Tickets:</strong> {selectedBooking.tickets} × {formatCurrency(selectedBooking.ticketPriceAtBooking)}
              </p>
              <p>
                <strong>Total Paid:</strong> {formatCurrency(selectedBooking.totalPrice)}
              </p>
              <p>
                <strong>Booked At:</strong> {formatDateTime(selectedBooking.bookedAt)}
              </p>
              <p>
                <strong>Status:</strong> {selectedBooking.status}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
