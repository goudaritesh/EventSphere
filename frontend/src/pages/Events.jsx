import { useEffect, useState } from 'react';
import {
  Search,
  RotateCcw,
  Sparkles,
  MapPin,
  Tag,
  IndianRupee,
  CalendarDays,
  Ticket,
  TrendingUp,
} from 'lucide-react';
import api from '../services/api';
import EventCard from '../components/EventCard';
import AlertBanner from '../components/AlertBanner';
import Tilt3D from '../components/Tilt3D';
import { getApiErrorMessage } from '../utils/apiError';
import { formatCurrency } from '../utils/formatters';

const CATEGORIES = [
  'Concert',
  'Conference',
  'Sports',
  'Theatre',
  'Technology',
  'Other',
];

const INITIAL_FILTERS = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export default function Events() {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchUpcomingEvents = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/events');
      setEvents(response.data.events || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load upcoming events.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUpcomingEvents();
  }, []);

  const executeSearch = async (nextFilters) => {
    setLoading(true);
    setError('');

    const params = Object.fromEntries(
      Object.entries(nextFilters).filter(([, value]) => value !== '')
    );

    try {
      if (Object.keys(params).length === 0) {
        await fetchUpcomingEvents();
        return;
      }
      const response = await api.get('/events/search', { params });
      setEvents(response.data.events || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to search events.'));
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (event) => {
    setFilters((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    await executeSearch(filters);
  };

  const handleCategoryChip = async (category) => {
    const nextCategory = filters.category === category ? '' : category;
    const nextFilters = { ...filters, category: nextCategory };
    setFilters(nextFilters);
    await executeSearch(nextFilters);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    fetchUpcomingEvents();
  };

  const totalSeatsAvailable = events.reduce(
    (sum, item) => sum + Number(item.availableSeats || 0),
    0
  );
  const spotlightEvent = events[0];

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#19142B] via-[#131020] to-[#0E0C18] p-6 sm:p-8 shadow-2xl lg:col-span-8">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-fuchsia-600/20 blur-3xl" />
          <div className="relative z-10 flex h-full flex-col justify-between gap-6">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/15 px-3 py-1 text-xs font-bold text-violet-200">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Curated Live Experiences
              </span>
              <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Upcoming Events
              </h1>
              <p className="max-w-xl text-sm text-slate-300">
                Discover concerts, conferences, sports, and theatre shows.
                Reserve seats atomically with instant digital ticket passes.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-md">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Upcoming
                </p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  {events.length}
                </p>
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                  <TrendingUp className="h-3 w-3" /> Live
                </span>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-md">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Seats Open
                </p>
                <p className="mt-1 text-2xl font-extrabold text-violet-300">
                  {totalSeatsAvailable}
                </p>
                <span className="mt-1 inline-block text-[11px] font-semibold text-slate-400">
                  Real-time count
                </span>
              </div>

              <div className="col-span-2 sm:col-span-1 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-md">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Confirmation
                </p>
                <p className="mt-1 text-2xl font-extrabold text-fuchsia-300">
                  Instant
                </p>
                <span className="mt-1 inline-block text-[11px] font-semibold text-slate-400">
                  Zero overselling
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleCategoryChip('')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  filters.category === ''
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'border border-white/15 bg-white/[0.06] text-slate-200 hover:bg-white/15'
                }`}
              >
                All
              </button>
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategoryChip(category)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    filters.category === category
                      ? 'bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow-md shadow-violet-600/30'
                      : 'border border-white/15 bg-white/[0.06] text-slate-200 hover:bg-white/15'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center lg:col-span-4">
          <Tilt3D intensity={14} className="w-full">
            <div className="animate-float-3d relative overflow-hidden rounded-3xl border border-white/20 bg-gradient-to-br from-violet-600/35 via-fuchsia-600/20 to-slate-900/90 p-6 shadow-2xl shadow-violet-900/40 backdrop-blur-2xl">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                  • Spotlight Pass
                </span>
                <Ticket className="h-5 w-5 text-violet-200" />
              </div>

              <div className="mt-6 space-y-2 translate-z-6">
                <p className="font-mono text-xs uppercase tracking-widest text-violet-200/80">
                  {spotlightEvent ? `#${spotlightEvent.eventCode}` : '#VIP-PASS'}
                </p>
                <h2 className="text-xl font-extrabold text-white line-clamp-2">
                  {spotlightEvent
                    ? spotlightEvent.name
                    : 'EventSphere Priority Access'}
                </h2>
                <p className="text-xs text-slate-300">
                  {spotlightEvent
                    ? spotlightEvent.venue
                    : 'Concerts · Tech Conferences · Sports'}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-dashed border-white/20 pt-4">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-300">
                    Starting From
                  </p>
                  <p className="text-xl font-extrabold text-white">
                    {spotlightEvent
                      ? formatCurrency(spotlightEvent.ticketPrice)
                      : '₹499'}
                  </p>
                </div>
                <div className="flex h-10 items-center gap-0.5 rounded-xl bg-white/90 px-3">
                  {[3, 1, 2, 1, 3, 2, 1, 2, 3, 1].map((w, idx) => (
                    <span
                      key={idx}
                      className="h-6 bg-slate-900"
                      style={{ width: `${w * 2}px` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </Tilt3D>
        </div>
      </section>

      <form
        onSubmit={handleSearch}
        className="rounded-3xl border border-white/10 bg-[#14121F]/80 p-5 shadow-lg backdrop-blur-xl space-y-4"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              name="name"
              type="text"
              value={filters.name}
              onChange={handleFilterChange}
              placeholder="Search by event name"
              aria-label="Search by event name"
              className="w-full rounded-xl border border-white/10 bg-white/[0.05] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-400 outline-none transition focus:border-violet-500 focus:bg-white/[0.08]"
            />
          </div>

          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              name="venue"
              type="text"
              value={filters.venue}
              onChange={handleFilterChange}
              placeholder="Filter by venue"
              aria-label="Filter by venue"
              className="w-full rounded-xl border border-white/10 bg-white/[0.05] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-400 outline-none transition focus:border-violet-500 focus:bg-white/[0.08]"
            />
          </div>

          <div className="relative">
            <Tag className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              name="category"
              value={filters.category}
              onChange={handleFilterChange}
              aria-label="Filter by category"
              className="w-full rounded-xl border border-white/10 bg-[#1A1728] pl-10 pr-3.5 py-2.5 text-sm text-white outline-none transition focus:border-violet-500"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <div className="relative w-1/2">
              <IndianRupee className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                name="minPrice"
                type="number"
                min="0"
                value={filters.minPrice}
                onChange={handleFilterChange}
                placeholder="Min ₹"
                aria-label="Minimum price"
                className="w-full rounded-xl border border-white/10 bg-white/[0.05] pl-7 pr-2.5 py-2.5 text-sm text-white placeholder-slate-400 outline-none transition focus:border-violet-500"
              />
            </div>
            <div className="relative w-1/2">
              <IndianRupee className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                name="maxPrice"
                type="number"
                min="0"
                value={filters.maxPrice}
                onChange={handleFilterChange}
                placeholder="Max ₹"
                aria-label="Maximum price"
                className="w-full rounded-xl border border-white/10 bg-white/[0.05] pl-7 pr-2.5 py-2.5 text-sm text-white placeholder-slate-400 outline-none transition focus:border-violet-500"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <CalendarDays className="h-4 w-4 text-violet-400" />
              <span>From</span>
              <input
                name="startDate"
                type="date"
                value={filters.startDate}
                onChange={handleFilterChange}
                className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-1.5 text-sm text-white outline-none focus:border-violet-500"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <span>To</span>
              <input
                name="endDate"
                type="date"
                value={filters.endDate}
                onChange={handleFilterChange}
                className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-1.5 text-sm text-white outline-none focus:border-violet-500"
              />
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2 text-sm font-bold text-white shadow-md shadow-violet-600/25 transition hover:from-violet-500 hover:to-fuchsia-500"
            >
              <Search className="h-4 w-4" />
              Search
            </button>
          </div>
        </div>
      </form>

      <AlertBanner variant="error" message={error} />

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-80 animate-pulse rounded-3xl border border-white/10 bg-white/[0.04] p-4"
            >
              <div className="h-40 rounded-2xl bg-white/10" />
              <div className="mt-4 h-5 w-3/4 rounded bg-white/10" />
              <div className="mt-3 h-4 w-1/2 rounded bg-white/5" />
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.03] p-14 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300">
            <Ticket className="h-6 w-6" />
          </div>
          <p className="text-base font-bold text-white">
            No upcoming events found
          </p>
          <p className="text-sm text-slate-400">
            Try clearing your filters or adjusting your date and price range.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((eventItem) => (
            <EventCard key={eventItem._id} event={eventItem} />
          ))}
        </div>
      )}
    </div>
  );
}
