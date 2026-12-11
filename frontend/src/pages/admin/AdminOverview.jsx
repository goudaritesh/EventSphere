import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  TicketCheck,
  CalendarDays,
  Armchair,
  AlertTriangle,
  Percent,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { adminService } from '../../services/adminService';
import StatCard from '../../components/admin/StatCard';
import DateRangeFilter from '../../components/admin/DateRangeFilter';
import InventoryAlert from '../../components/admin/InventoryAlert';
import AnalyticsChart from '../../components/admin/AnalyticsChart';
import AlertBanner from '../../components/AlertBanner';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export default function AdminOverview() {
  const [range, setRange] = useState('all');
  const [dates, setDates] = useState({ startDate: '', endDate: '' });
  const [dashboard, setDashboard] = useState(null);
  const [alerts, setAlerts] = useState({ lowStockEvents: [], soldOutEvents: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params =
        range === 'custom'
          ? { range, startDate: dates.startDate, endDate: dates.endDate }
          : { range };
      const [dashData, alertData] = await Promise.all([
        adminService.getDashboard(params),
        adminService.getInventoryAlerts(),
      ]);
      setDashboard(dashData);
      setAlerts(alertData);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load admin overview.'));
    } finally {
      setLoading(false);
    }
  }, [range, dates.startDate, dates.endDate]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const kpis = dashboard?.kpis || {};
  const trend = dashboard?.revenueTrend || [];
  const topEvents = dashboard?.topEvents || [];
  const recentBookings = dashboard?.recentBookings || [];

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-slate-900 bg-craft-grid px-6 py-7 text-white shadow-lg sm:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center rounded-md bg-indigo-500/20 px-2.5 py-1 text-xs font-bold text-indigo-200 ring-1 ring-inset ring-indigo-400/30">
              Executive BI · MongoDB Live Data
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
              Dashboard Overview
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Event operations, confirmed ticket revenue, and live seat inventory.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/events"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-500"
            >
              <span>Manage Events</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/admin/analytics"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/20"
            >
              <span>Deep Analytics</span>
            </Link>
          </div>
        </div>
      </div>

      <DateRangeFilter
        range={range}
        startDate={dates.startDate}
        endDate={dates.endDate}
        onRangeChange={(nextRange) => setRange(nextRange)}
        onDateChange={(key, value) =>
          setDates((prev) => ({ ...prev, [key]: value }))
        }
      />

      <AlertBanner variant="error" message={error} />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              title="Confirmed Revenue"
              value={formatCurrency(kpis.totalRevenue)}
              subtitle={`${kpis.confirmedBookings || 0} confirmed booking(s)`}
              icon={IndianRupee}
              accentClass="bg-emerald-50 text-emerald-700"
            />
            <StatCard
              title="Tickets Sold"
              value={(kpis.ticketsSold || 0).toLocaleString('en-IN')}
              subtitle={`Avg order ${formatCurrency(kpis.avgOrderValue)}`}
              icon={TicketCheck}
              accentClass="bg-indigo-50 text-indigo-600"
            />
            <StatCard
              title="Upcoming / Total Events"
              value={`${kpis.upcomingEvents || 0} / ${kpis.totalEvents || 0}`}
              subtitle="Scheduled active events"
              icon={CalendarDays}
              accentClass="bg-sky-50 text-sky-600"
            />
            <StatCard
              title="Available Seats"
              value={(kpis.availableSeats || 0).toLocaleString('en-IN')}
              subtitle={`Out of ${(kpis.totalCapacity || 0).toLocaleString('en-IN')} capacity`}
              icon={Armchair}
              accentClass="bg-violet-50 text-violet-600"
            />
            <StatCard
              title="Cancellation Rate"
              value={`${kpis.cancellationRate || 0}%`}
              subtitle={`${kpis.cancelledTickets || 0} cancelled ticket(s)`}
              icon={Percent}
              accentClass="bg-rose-50 text-rose-600"
            />
            <StatCard
              title="Inventory Alerts"
              value={(kpis.lowStockCount || 0) + (kpis.soldOutCount || 0)}
              subtitle={`${kpis.soldOutCount || 0} sold out · ${kpis.lowStockCount || 0} low stock`}
              icon={AlertTriangle}
              accentClass="bg-amber-50 text-amber-700"
            />
          </div>

          <InventoryAlert
            lowStockEvents={alerts.lowStockEvents}
            soldOutEvents={alerts.soldOutEvents}
          />

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <AnalyticsChart
                title="Revenue Trend"
                subtitle="Confirmed booking revenue calculated from stored booking totals"
                isEmpty={trend.length === 0}
                emptyMessage="No confirmed bookings in this period yet."
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#4f46e5"
                      strokeWidth={2.5}
                      fill="url(#revGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </AnalyticsChart>
            </div>

            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-extrabold text-slate-900">
                  Top Events
                </h3>
                <Link
                  to="/admin/inventory"
                  className="text-xs font-bold text-indigo-600 hover:underline"
                >
                  Inventory →
                </Link>
              </div>
              {topEvents.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-500">
                  No events available.
                </p>
              ) : (
                <ul className="space-y-3">
                  {topEvents.map((evt) => (
                    <li
                      key={evt._id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {evt.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {evt.soldTickets} sold · {evt.availableSeats} left
                        </p>
                      </div>
                      <span className="shrink-0 font-bold tabular-nums text-sm text-emerald-700">
                        {formatCurrency(evt.confirmedRevenue)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-extrabold text-slate-900">
                Recent Customer Bookings
              </h3>
              <Link
                to="/admin/bookings"
                className="text-xs font-bold text-indigo-600 hover:underline"
              >
                View all bookings →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50">
                  <tr>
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
                    <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                      Booked At
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentBookings.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-xs text-slate-500"
                      >
                        No customer bookings recorded yet.
                      </td>
                    </tr>
                  ) : (
                    recentBookings.map((booking) => (
                      <tr key={booking._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {booking.user?.name || 'Customer'}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {booking.event?.name || 'Event'}
                        </td>
                        <td className="px-4 py-3 tabular-nums font-semibold">
                          {booking.tickets}
                        </td>
                        <td className="px-4 py-3 tabular-nums font-bold text-slate-900">
                          {formatCurrency(booking.totalPrice)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                              booking.status === 'confirmed'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {booking.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {formatDateTime(booking.bookedAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
