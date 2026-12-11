import { Fragment, useCallback, useEffect, useState } from 'react';
import { Search, ChevronDown, ChevronUp } from 'lucide-react';
import { adminService } from '../../services/adminService';
import AlertBanner from '../../components/AlertBanner';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export default function CustomerManagement() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState('');
  const [data, setData] = useState({
    totalCustomers: 0,
    customers: [],
    pagination: { page: 1, totalPages: 1 },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getCustomers({ q, page, limit: 15 });
      setData(res);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load customers.'));
    } finally {
      setLoading(false);
    }
  }, [q, page]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-slate-900 bg-craft-grid px-6 py-7 text-white shadow-lg sm:px-8">
        <span className="inline-flex items-center rounded-md bg-indigo-500/20 px-2.5 py-1 text-xs font-bold text-indigo-200 ring-1 ring-inset ring-indigo-400/30">
          Read-Only Customer Intelligence
        </span>
        <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
          Customer Directory ({data.totalCustomers || 0})
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Customer profiles, registration dates, ticket totals, and recent booking history.
        </p>
      </div>

      <AlertBanner variant="error" message={error} />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search customers by name or email..."
              aria-label="Search customers"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Customer
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Registered
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Bookings
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Tickets
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                  Confirmed Spend
                </th>
                <th className="px-4 py-3 text-right text-xs font-bold uppercase text-slate-500">
                  History
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                    Loading customers...
                  </td>
                </tr>
              ) : (data.customers || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                    No customers found.
                  </td>
                </tr>
              ) : (
                data.customers.map((customer) => {
                  const isOpen = expandedId === customer._id;
                  return (
                    <Fragment key={customer._id}>
                      <tr className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-slate-900">{customer.name}</p>
                          <p className="text-xs text-slate-500">{customer.email}</p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {formatDateTime(customer.createdAt)}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums font-semibold">
                          {customer.totalBookings}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums font-semibold">
                          {customer.totalTickets}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums font-bold text-emerald-700">
                          {formatCurrency(customer.totalSpent)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(isOpen ? '' : customer._id)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <span>{isOpen ? 'Hide' : 'Bookings'}</span>
                            {isOpen ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={6} className="px-6 py-4">
                            {(customer.recentBookings || []).length === 0 ? (
                              <p className="text-xs text-slate-500">
                                No booking history for this customer yet.
                              </p>
                            ) : (
                              <ul className="space-y-1.5 text-xs">
                                {customer.recentBookings.map((b) => (
                                  <li
                                    key={b._id}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                                  >
                                    <span className="font-semibold text-slate-800">
                                      {b.event?.name || 'Event'} ({b.tickets} tickets)
                                    </span>
                                    <span className="text-slate-500">
                                      {formatCurrency(b.totalPrice)} · {b.status} ·{' '}
                                      {formatDateTime(b.bookedAt)}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
