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
} from 'lucide-react';
import api from '../services/api';
import EventCard from '../components/EventCard';
import AlertBanner from '../components/AlertBanner';
import { extractApiError } from '../utils/formatters';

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
      setError(extractApiError(err, 'Failed to load upcoming events.'));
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
      setError(extractApiError(err, 'Failed to search events.'));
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

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-900 px-6 py-10 text-white shadow-xl sm:px-10 sm:py-12">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-fuchsia-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Live Experiences & Instant Tickets
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Upcoming Events
            </h1>
            <p className="text-sm text-indigo-100/90 sm:text-base">
              Discover standout concerts, tech conferences, sports matchups, and
              theatre shows. Filter by venue, dates, or budget and lock in your
              seats in seconds.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
              <p className="text-xs text-indigo-200">Showing</p>
              <p className="text-xl font-extrabold">{events.length} Events</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
              <p className="text-xs text-indigo-200">Booking</p>
              <p className="text-xl font-extrabold">Instant</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleCategoryChip('')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              filters.category === ''
                ? 'bg-white text-slate-900 shadow-sm'
                : 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            All Events
          </button>
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => handleCategoryChip(category)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filters.category === category
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm space-y-4"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              name="name"
              type="text"
              value={filters.name}
              onChange={handleFilterChange}
              placeholder="Search by event name"
              aria-label="Search by event name"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-9 pr-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              name="venue"
              type="text"
              value={filters.venue}
              onChange={handleFilterChange}
              placeholder="Filter by venue"
              aria-label="Filter by venue"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-9 pr-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="relative">
            <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              name="category"
              value={filters.category}
              onChange={handleFilterChange}
              aria-label="Filter by category"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-9 pr-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200"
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-7 pr-2.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200"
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-7 pr-2.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <CalendarDays className="h-4 w-4 text-slate-400" />
              <span>From</span>
              <input
                name="startDate"
                type="date"
                value={filters.startDate}
                onChange={handleFilterChange}
                className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <span>To</span>
              <input
                name="endDate"
                type="date"
                value={filters.endDate}
                onChange={handleFilterChange}
                className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
              />
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:from-indigo-700 hover:to-violet-700"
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
              className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="h-24 rounded-xl bg-slate-200" />
              <div className="mt-4 h-5 w-3/4 rounded bg-slate-200" />
              <div className="mt-3 h-4 w-1/2 rounded bg-slate-100" />
              <div className="mt-6 h-10 rounded-xl bg-slate-100" />
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-14 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Ticket className="h-6 w-6" />
          </div>
          <p className="text-base font-bold text-slate-900">
            No upcoming events found
          </p>
          <p className="text-sm text-slate-500">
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
