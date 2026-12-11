import { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  CalendarDays,
  Users,
  IndianRupee,
  ShieldCheck,
} from 'lucide-react';
import api from '../services/api';
import AlertBanner from '../components/AlertBanner';
import {
  extractApiError,
  formatCurrency,
  formatDateTime,
} from '../utils/formatters';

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
};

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
      setError(extractApiError(err, 'Failed to load events.'));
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
      eventCode: form.eventCode,
      name: form.name,
      venue: form.venue,
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      availableSeats: Number(form.availableSeats),
    };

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
        setEvents((prev) => [...prev, response.data.event]);
        setSuccessMessage('Event created successfully.');
      }
      resetForm();
    } catch (err) {
      setError(extractApiError(err, 'Failed to save event.'));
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
      setError(extractApiError(err, 'Failed to delete event.'));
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
      setError(extractApiError(err, 'Failed to add seats.'));
    }
  };

  const totalSeats = events.reduce(
    (sum, item) => sum + Number(item.availableSeats || 0),
    0
  );
  const avgPrice =
    events.length > 0
      ? Math.round(
          events.reduce((sum, item) => sum + Number(item.ticketPrice || 0), 0) /
            events.length
        )
      : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-950 via-indigo-950 to-violet-900 px-6 py-7 text-white shadow-lg sm:px-8">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Console
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-indigo-100/85">
            Create, update, and manage EventSphere events and seat capacity.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <CalendarDays className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Upcoming Events
            </p>
            <p className="text-2xl font-extrabold text-slate-900">
              {events.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Users className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Available Seats
            </p>
            <p className="text-2xl font-extrabold text-slate-900">
              {totalSeats}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <IndianRupee className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Avg Ticket Price
            </p>
            <p className="text-2xl font-extrabold text-slate-900">
              {formatCurrency(avgPrice)}
            </p>
          </div>
        </div>
      </div>

      <AlertBanner variant="success" message={successMessage} />
      <AlertBanner variant="error" message={error} />

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-7 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            {editingId ? 'Update Event' : 'Create New Event'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg px-3 py-1 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200"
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200"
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200"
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200"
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200"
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200"
              />
            </div>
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          {editingId ? 'Update Event' : 'Create Event'}
        </button>
      </form>

      <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            Manage Events ({events.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-500">
            Loading events...
          </div>
        ) : events.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            No upcoming events found. Create one above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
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
                {events.map((eventItem) => (
                  <tr
                    key={eventItem._id}
                    className="transition hover:bg-indigo-50/30"
                  >
                    <td className="px-5 py-4 font-mono text-xs font-bold text-indigo-700">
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
                    <td className="px-5 py-4 font-bold text-slate-900">
                      {formatCurrency(eventItem.ticketPrice)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          eventItem.availableSeats === 0
                            ? 'bg-red-50 text-red-700'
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
                          className="w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddSeats(eventItem._id)}
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800"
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
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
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
        )}
      </div>
    </div>
  );
}
