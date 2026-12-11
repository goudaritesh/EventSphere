import { useCallback, useEffect, useState } from 'react';
import { Download, MapPin, TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { adminService } from '../../services/adminService';
import DateRangeFilter from '../../components/admin/DateRangeFilter';
import AnalyticsChart from '../../components/admin/AnalyticsChart';
import AlertBanner from '../../components/AlertBanner';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatCurrency } from '../../utils/formatters';

const CHART_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ec4899', '#0ea5e9', '#64748b'];

export default function Analytics() {
  const [range, setRange] = useState('all');
  const [dates, setDates] = useState({ startDate: '', endDate: '' });
  const [revenueData, setRevenueData] = useState({});
  const [bookingData, setBookingData] = useState({});
  const [eventData, setEventData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params =
        range === 'custom'
          ? { range, startDate: dates.startDate, endDate: dates.endDate }
          : { range };
      const [rev, bkg, evt] = await Promise.all([
        adminService.getRevenueAnalytics(params),
        adminService.getBookingAnalytics(params),
        adminService.getEventAnalytics(params),
      ]);
      setRevenueData(rev);
      setBookingData(bkg);
      setEventData(evt);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load analytics data.'));
    } finally {
      setLoading(false);
    }
  }, [range, dates.startDate, dates.endDate]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleExportCsv = () => {
    const rows = eventData.demandForecast || [];
    const header = [
      'Event Code',
      'Name',
      'Category',
      'Venue',
      'Sold Tickets',
      'Available Seats',
      'Confirmed Revenue',
      'Daily Velocity',
      'Demand Tier',
    ];
    const csvLines = [
      header.join(','),
      ...rows.map((r) =>
        [
          r.eventCode,
          `"${String(r.name || '').replace(/"/g, '""')}"`,
          r.category,
          `"${String(r.venue || '').replace(/"/g, '""')}"`,
          r.soldTickets,
          r.availableSeats,
          r.revenue,
          r.dailyVelocity,
          r.demandTier,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `eventsphere-analytics-${range}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const dailyTrend = revenueData.dailyTrend || [];
  const categorySales = revenueData.categorySales || [];
  const statusBreakdown = (bookingData.statusBreakdown || []).filter((s) => s.count > 0);
  const topEvents = eventData.topEvents || [];
  const inventoryDistribution = eventData.inventoryDistribution || [];
  const venuePerf = bookingData.geoVenuePerformance || [];
  const timeSlots = bookingData.timeOfDayDistribution || [];
  const forecastRows = eventData.demandForecast || [];

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-slate-900 bg-craft-grid px-6 py-7 text-white shadow-lg sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center rounded-md bg-indigo-500/20 px-2.5 py-1 text-xs font-bold text-indigo-200 ring-1 ring-inset ring-indigo-400/30">
              Analytics, Geo-Temporal BI &amp; Velocity Forecast
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
              Analytics &amp; Reports
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Revenue excludes cancelled bookings; figures use locked booking-time totalPrice.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-sm transition hover:bg-indigo-50"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV Report</span>
          </button>
        </div>
      </div>

      <DateRangeFilter
        range={range}
        startDate={dates.startDate}
        endDate={dates.endDate}
        onRangeChange={setRange}
        onDateChange={(key, value) =>
          setDates((prev) => ({ ...prev, [key]: value }))
        }
      />

      <AlertBanner variant="error" message={error} />

      {loading ? (
        <div className="p-10 text-center text-sm text-slate-500">
          Computing MongoDB aggregations...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <AnalyticsChart
              title="Revenue Over Time"
              subtitle="Daily confirmed ticket revenue (₹)"
              isEmpty={dailyTrend.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </AnalyticsChart>

            <AnalyticsChart
              title="Ticket Sales Over Time"
              subtitle="Confirmed ticket volume per day"
              isEmpty={dailyTrend.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="ticketsSold" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </AnalyticsChart>

            <AnalyticsChart
              title="Bookings by Category"
              subtitle="Confirmed revenue distribution by event category"
              isEmpty={categorySales.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categorySales}
                    dataKey="revenue"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label
                  >
                    {categorySales.map((entry, idx) => (
                      <Cell
                        key={entry.category}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </AnalyticsChart>

            <AnalyticsChart
              title="Inventory Distribution"
              subtitle="Sold vs. available seats across top-capacity events"
              isEmpty={inventoryDistribution.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={inventoryDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="eventCode" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="sold" stackId="inv" fill="#4f46e5" name="Sold" />
                  <Bar dataKey="available" stackId="inv" fill="#cbd5e1" name="Available" />
                </BarChart>
              </ResponsiveContainer>
            </AnalyticsChart>

            <AnalyticsChart
              title="Top 5 Events by Revenue"
              subtitle="Highest-earning events in the selected period"
              isEmpty={topEvents.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topEvents} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="eventCode"
                    width={70}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#0ea5e9" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </AnalyticsChart>

            <AnalyticsChart
              title="Booking Status Ratio"
              subtitle="Confirmed vs. cancelled bookings"
              isEmpty={statusBreakdown.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusBreakdown}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={85}
                    paddingAngle={4}
                    label
                  >
                    {statusBreakdown.map((entry) => (
                      <Cell
                        key={entry.status}
                        fill={entry.status === 'confirmed' ? '#10b981' : '#f43f5e'}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </AnalyticsChart>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <MapPin className="h-4 w-4 text-indigo-600" />
                <h3 className="text-base font-extrabold text-slate-900">
                  Geo-Temporal Venue Demand
                </h3>
              </div>
              {venuePerf.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  No venue booking activity in this period.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {venuePerf.slice(0, 6).map((v) => (
                    <li
                      key={v.venue}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{v.venue}</p>
                        <p className="text-slate-500">
                          {v.ticketsSold} tickets · {v.bookings} bookings
                        </p>
                      </div>
                      <span className="font-extrabold tabular-nums text-emerald-700">
                        {formatCurrency(v.revenue)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <TrendingUp className="h-4 w-4 text-indigo-600" />
                <h3 className="text-base font-extrabold text-slate-900">
                  Event Time-Slot Demand
                </h3>
              </div>
              {timeSlots.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  No time-slot booking data in this period.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {timeSlots.map((slot) => (
                    <li
                      key={slot.slot}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{slot.slot}</p>
                        <p className="text-slate-500">
                          {slot.tickets} tickets across {slot.bookings} bookings
                        </p>
                      </div>
                      <span className="font-extrabold tabular-nums text-indigo-700">
                        {formatCurrency(slot.revenue)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-extrabold text-slate-900">
                Historical Velocity Demand Forecast (JS Baseline)
              </h3>
              <p className="text-xs text-slate-500">
                Calculated from observed confirmed ticket sales velocity over the selected period (`availableSeats / dailyVelocity`).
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
                      Sold / Cap
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                      Daily Velocity
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                      Est. Sell-Out
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                      Demand Tier
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {forecastRows.map((row) => (
                    <tr key={row._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {row.name} (#{row.eventCode})
                      </td>
                      <td className="px-4 py-3 tabular-nums text-xs text-slate-600">
                        {row.soldTickets} / {row.capacity}
                      </td>
                      <td className="px-4 py-3 tabular-nums font-semibold">
                        {row.dailyVelocity} / day
                      </td>
                      <td className="px-4 py-3 tabular-nums text-xs text-slate-600">
                        {row.estimatedDaysToSellOut === 0
                          ? 'Sold out'
                          : row.estimatedDaysToSellOut !== null
                            ? `~${row.estimatedDaysToSellOut} day(s)`
                            : 'No velocity yet'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            row.demandTier === 'High'
                              ? 'bg-rose-50 text-rose-700'
                              : row.demandTier === 'Moderate'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {row.demandTier}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
