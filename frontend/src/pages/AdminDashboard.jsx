import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  CalendarDays,
  Users,
  IndianRupee,
  ShieldCheck,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import api from '../services/api';
import AlertBanner from '../components/AlertBanner';
import { getApiErrorMessage } from '../utils/apiError';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const CATEGORIES = [
  'Concert',
  'Conference',
  'Sports',
  'Theatre',
  'Technology',
  'Other',
];

const INITIAL_FORM = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'Conference',
  dateTime: '',
  ticketPrice: '',
  availableSeats: '',
  imageUrl: '',
};

const ROWS_PER_PAGE = 10;

const toDateTimeLocal = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

export default function AdminDashboard() {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState('');
  const [seatInputs, setSeatInputs] = useState({});
  const [tableQuery, setTableQuery] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const fetchEvents = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/events');
      setEvents(response.data.events || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load events.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleFormChange = (event) => {
    setForm((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccessMessage('');
    setSubmitting(true);

    const payload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      ...(form.imageUrl.trim() ? { imageUrl: form.imageUrl.trim() } : {}),
    };

    if (!editingId) {
      payload.availableSeats = Number(form.availableSeats);
    }

    try {
      if (editingId) {
        const response = await api.put(`/events/${editingId}`, payload);
        setEvents((prev) =>
          prev.map((item) =>
            item._id === editingId ? response.data.event : item
          )
        );
        setSuccessMessage('Event updated successfully.');
      } else {
        const response = await api.post('/events', payload);
        setEvents((prev) => [response.data.event, ...prev]);
        setSuccessMessage('Event created successfully.');
      }
      resetForm();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save event.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (eventItem) => {
    setEditingId(eventItem._id);
    setForm({
      eventCode: eventItem.eventCode,
      name: eventItem.name,
      venue: eventItem.venue,
      category: eventItem.category,
      dateTime: toDateTimeLocal(eventItem.dateTime),
      ticketPrice: String(eventItem.ticketPrice),
      availableSeats: String(eventItem.availableSeats),
      imageUrl: eventItem.imageUrl || '',
    });
    setError('');
    setSuccessMessage('');
  };

  const handleDelete = async (eventId) => {
    setError('');
    setSuccessMessage('');
    try {
      await api.delete(`/events/${eventId}`);
      setEvents((prev) => prev.filter((item) => item._id !== eventId));
      if (editingId === eventId) resetForm();
      setSuccessMessage('Event deleted successfully.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete event.'));
    }
  };

  const handleAddSeats = async (eventId) => {
    const seats = Number(seatInputs[eventId]);
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a positive whole number of seats to add.');
      return;
    }

    setError('');
    setSuccessMessage('');
    try {
      const response = await api.post(`/events/${eventId}/add-seats`, {
        seats,
      });
      setEvents((prev) =>
        prev.map((item) =>
          item._id === eventId ? response.data.event : item
        )
      );
      setSeatInputs((prev) => ({ ...prev, [eventId]: '' }));
      setSuccessMessage('Seats added successfully.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to add seats.'));
    }
  };

  const filteredEvents = useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.eventCode.toLowerCase().includes(q) ||
        item.venue.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [events, tableQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredEvents.length / ROWS_PER_PAGE)
  );
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * ROWS_PER_PAGE;
  const visibleEvents = filteredEvents.slice(
    startIndex,
    startIndex + ROWS_PER_PAGE
  );

  const totalSeats = events.reduce(
    (sum, item) => sum + Number(item.availableSeats || 0),
    0
  );
  const soldOutCount = events.filter(
    (item) => Number(item.availableSeats || 0) === 0
  ).length;
  const avgPrice =
    events.length > 0
      ? Math.round(
          events.reduce((sum, item) => sum + Number(item.ticketPrice || 0), 0) /
            events.length
        )
      : 0;

  return (
    <div className="space-y-7">
      <div className="rounded-3xl bg-slate-900 bg-craft-grid px-6 py-7 text-white shadow-lg sm:px-8">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-500/20 px-2.5 py-1 text-xs font-bold text-indigo-200 ring-1 ring-inset ring-indigo-400/30">
          <ShieldCheck className="h-3.5 w-3.5" />
          Admin Console
        </span>
        <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Create, update, and manage EventSphere events and live seat inventory.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Upcoming Events
            </p>
            <CalendarDays className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-900">
            {events.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Active schedule</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Available Seats
            </p>
            <Users className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-900">
            {totalSeats.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-slate-500">Total live capacity</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Avg Ticket Price
            </p>
            <IndianRupee className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-900">
            {formatCurrency(avgPrice)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Catalog average</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Sold Out
            </p>
            <ShieldCheck className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-900">
            {soldOutCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Need seat top-up</p>
        </div>
      </div>

      <AlertBanner variant="success" message={successMessage} />
      <AlertBanner variant="error" message={error} />

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            {editingId ? 'Update Event' : 'Create New Event'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label
              htmlFor="eventCode"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              Event Code
            </label>
            <input
              id="eventCode"
              name="eventCode"
              value={form.eventCode}
              onChange={handleFormChange}
              required
              placeholder="EVT001"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="name"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              Event Name
            </label>
            <input
              id="name"
              name="name"
              value={form.name}
              onChange={handleFormChange}
              required
              placeholder="JS Conference 2027"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="venue"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              Venue
            </label>
            <input
              id="venue"
              name="venue"
              value={form.venue}
              onChange={handleFormChange}
              required
              placeholder="Convention Centre"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="category"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              Category
            </label>
            <select
              id="category"
              name="category"
              value={form.category}
              onChange={handleFormChange}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="dateTime"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              Date & Time
            </label>
            <input
              id="dateTime"
              name="dateTime"
              type="datetime-local"
              value={form.dateTime}
              onChange={handleFormChange}
              required
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ticketPrice"
                className="block text-sm font-semibold text-slate-700 mb-1"
              >
                Ticket Price
              </label>
              <input
                id="ticketPrice"
                name="ticketPrice"
                type="number"
                min="0"
                value={form.ticketPrice}
                onChange={handleFormChange}
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>

            {!editingId ? (
              <div>
                <label
                  htmlFor="availableSeats"
                  className="block text-sm font-semibold text-slate-700 mb-1"
                >
                  Available Seats
                </label>
                <input
                  id="availableSeats"
                  name="availableSeats"
                  type="number"
                  min="0"
                  step="1"
                  value={form.availableSeats}
                  onChange={handleFormChange}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
            ) : (
              <div className="flex flex-col justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                <span className="font-bold text-slate-900">
                  Current seats:{' '}
                  {events.find((item) => item._id === editingId)
                    ?.availableSeats ?? 0}
                </span>
                <span className="text-slate-500">Use Add Seats in table</span>
              </div>
            )}
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label
              htmlFor="imageUrl"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              Event Image URL (Optional)
            </label>
            <input
              id="imageUrl"
              name="imageUrl"
              type="text"
              value={form.imageUrl}
              onChange={handleFormChange}
              placeholder="Leave blank to auto-assign a matching theme photo"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          {editingId ? 'Update Event' : 'Create Event'}
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-extrabold text-slate-900">
            Manage Events ({filteredEvents.length})
          </h2>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={tableQuery}
              onChange={(e) => {
                setTableQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Filter events by name, code, venue..."
              aria-label="Filter admin events"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-500">
            Loading events...
          </div>
        ) : visibleEvents.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            No upcoming events found.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Code</th>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Price</th>
                    <th className="px-5 py-3.5">Seats</th>
                    <th className="px-5 py-3.5">Add Seats</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleEvents.map((eventItem) => (
                    <tr
                      key={eventItem._id}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-4 font-mono text-xs font-bold text-indigo-600">
                        {eventItem.eventCode}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">
                          {eventItem.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {eventItem.venue} · {eventItem.category}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {formatDateTime(eventItem.dateTime)}
                      </td>
                      <td className="px-5 py-4 font-bold tabular-nums text-slate-900">
                        {formatCurrency(eventItem.ticketPrice)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                            eventItem.availableSeats === 0
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {eventItem.availableSeats}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="1"
                            step="1"
                            aria-label={`Seats to add for ${eventItem.eventCode}`}
                            placeholder="+Seats"
                            value={seatInputs[eventItem._id] || ''}
                            onChange={(e) =>
                              setSeatInputs((prev) => ({
                                ...prev,
                                [eventItem._id]: e.target.value,
                              }))
                            }
                            className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddSeats(eventItem._id)}
                            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-600"
                          >
                            Add Seats
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(eventItem)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(eventItem._id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-200 px-6 py-3.5 text-xs">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <span className="font-semibold text-slate-600">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
