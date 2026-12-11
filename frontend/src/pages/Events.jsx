import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  RotateCcw,
  MapPin,
  Tag,
  IndianRupee,
  CalendarDays,
  Ticket,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
} from 'lucide-react';
import api from '../services/api';
import EventCard from '../components/EventCard';
import AlertBanner from '../components/AlertBanner';
import { getApiErrorMessage } from '../utils/apiError';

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

const EVENTS_PER_PAGE = 12;

export default function Events() {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [sortBy, setSortBy] = useState('date_asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchUpcomingEvents = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/events');
      setEvents(response.data.events || []);
      setCurrentPage(1);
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
      setCurrentPage(1);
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
    setSortBy('date_asc');
    fetchUpcomingEvents();
  };

  const sortedEvents = useMemo(() => {
    const list = [...events];
    if (sortBy === 'price_asc') {
      return list.sort((a, b) => a.ticketPrice - b.ticketPrice);
    }
    if (sortBy === 'price_desc') {
      return list.sort((a, b) => b.ticketPrice - a.ticketPrice);
    }
    if (sortBy === 'seats_desc') {
      return list.sort((a, b) => b.availableSeats - a.availableSeats);
    }
    return list.sort(
      (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
    );
  }, [events, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(sortedEvents.length / EVENTS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * EVENTS_PER_PAGE;
  const paginatedEvents = sortedEvents.slice(
    startIndex,
    startIndex + EVENTS_PER_PAGE
  );

  const totalSeatsAvailable = events.reduce(
    (sum, item) => sum + Number(item.availableSeats || 0),
    0
  );

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-3xl bg-slate-900 bg-craft-grid px-6 py-9 text-white shadow-lg sm:px-10 sm:py-11">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Live Event Catalog · Instant Ticket Confirmation
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Upcoming Events
            </h1>
            <p className="text-sm text-slate-300 sm:text-base">
              Discover curated concerts, conferences, sports, and theatre
              experiences. Search across venues, dates, and budgets with
              concurrency-safe seat booking.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:flex">
            <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Matching Events
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-white">
                {events.length}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Open Seats
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-400">
                {totalSeatsAvailable.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleCategoryChip('')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              filters.category === ''
                ? 'bg-white text-slate-900 shadow-sm'
                : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            All Categories
          </button>
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => handleCategoryChip(category)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                filters.category === category
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              name="name"
              type="text"
              value={filters.name}
              onChange={handleFilterChange}
              placeholder="Search by event name"
              aria-label="Search by event name"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="relative">
            <Tag className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              name="category"
              value={filters.category}
              onChange={handleFilterChange}
              aria-label="Filter by category"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-7 pr-2.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-7 pr-2.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <CalendarDays className="h-4 w-4 text-slate-400" />
              <span>From</span>
              <input
                name="startDate"
                type="date"
                value={filters.startDate}
                onChange={handleFilterChange}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <span>To</span>
              <input
                name="endDate"
                type="date"
                value={filters.endDate}
                onChange={handleFilterChange}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <ArrowUpDown className="h-4 w-4 text-slate-400" />
              <select
                aria-label="Sort events"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setCurrentPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
              >
                <option value="date_asc">Date: Soonest first</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="seats_desc">Availability: Most seats</option>
              </select>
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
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
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="h-5 w-1/3 rounded bg-slate-200" />
              <div className="mt-4 h-6 w-3/4 rounded bg-slate-200" />
              <div className="mt-4 h-4 w-1/2 rounded bg-slate-100" />
              <div className="mt-10 h-10 rounded-xl bg-slate-100" />
            </div>
          ))}
        </div>
      ) : sortedEvents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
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
        <>
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>
              Showing {startIndex + 1}–
              {Math.min(startIndex + EVENTS_PER_PAGE, sortedEvents.length)} of{' '}
              {sortedEvents.length} upcoming events
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {paginatedEvents.map((eventItem) => (
              <EventCard key={eventItem._id} event={eventItem} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Events pagination"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>

              <span className="text-xs font-semibold text-slate-600">
                Page {safePage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
