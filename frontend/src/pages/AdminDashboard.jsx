import { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  CalendarDays,
  Users,
  IndianRupee,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import api from '../services/api';
import AlertBanner from '../components/AlertBanner';
import Tilt3D from '../components/Tilt3D';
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
        setEvents((prev) => [...prev, response.data.event]);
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
      <div className="rounded-3xl border border-white/10 bg-gradient-to-r from-[#19142B] via-[#131020] to-[#1D1230] px-6 py-7 text-white shadow-xl sm:px-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/15 px-3 py-1 text-xs font-bold text-violet-200">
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Tilt3D intensity={6}>
          <div className="rounded-2xl border border-white/10 bg-[#14121F]/90 p-5 shadow-lg backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Upcoming Events
              </p>
              <CalendarDays className="h-4 w-4 text-violet-400" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-white">
              {events.length}
            </p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
              <TrendingUp className="h-3 w-3" /> Active Schedule
            </span>
          </div>
        </Tilt3D>

        <Tilt3D intensity={6}>
          <div className="rounded-2xl border border-white/10 bg-[#14121F]/90 p-5 shadow-lg backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Available Seats
              </p>
              <Users className="h-4 w-4 text-fuchsia-400" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-violet-300">
              {totalSeats}
            </p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-bold text-violet-200">
              Live Capacity
            </span>
          </div>
        </Tilt3D>

        <Tilt3D intensity={6}>
          <div className="rounded-2xl border border-white/10 bg-[#14121F]/90 p-5 shadow-lg backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Avg Ticket Price
              </p>
              <IndianRupee className="h-4 w-4 text-amber-300" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-fuchsia-300">
              {formatCurrency(avgPrice)}
            </p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
              Catalog Average
            </span>
          </div>
        </Tilt3D>
      </div>

      <AlertBanner variant="success" message={successMessage} />
      <AlertBanner variant="error" message={error} />

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-white/10 bg-[#14121F]/90 p-6 sm:p-7 shadow-xl backdrop-blur-xl space-y-5"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h2 className="text-lg font-extrabold text-white">
            {editingId ? 'Update Event' : 'Create New Event'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-white/10 px-3 py-1 text-xs font-semibold text-slate-300 hover:bg-white/10"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label
              htmlFor="eventCode"
              className="block text-sm font-semibold text-slate-300 mb-1"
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
              className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label
              htmlFor="name"
              className="block text-sm font-semibold text-slate-300 mb-1"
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
              className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label
              htmlFor="venue"
              className="block text-sm font-semibold text-slate-300 mb-1"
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
              className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label
              htmlFor="category"
              className="block text-sm font-semibold text-slate-300 mb-1"
            >
              Category
            </label>
            <select
              id="category"
              name="category"
              value={form.category}
              onChange={handleFormChange}
              className="w-full rounded-xl border border-white/10 bg-[#1A1728] px-3.5 py-2.5 text-sm text-white outline-none focus:border-violet-500"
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
              className="block text-sm font-semibold text-slate-300 mb-1"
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
              className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-sm text-white outline-none focus:border-violet-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ticketPrice"
                className="block text-sm font-semibold text-slate-300 mb-1"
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
                className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-sm text-white outline-none focus:border-violet-500"
              />
            </div>
            {!editingId ? (
              <div>
                <label
                  htmlFor="availableSeats"
                  className="block text-sm font-semibold text-slate-300 mb-1"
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
                  className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-sm text-white outline-none focus:border-violet-500"
                />
              </div>
            ) : (
              <div className="flex flex-col justify-center rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-300">
                <span className="font-semibold text-white">
                  Current seats:{' '}
                  {events.find((item) => item._id === editingId)
                    ?.availableSeats ?? 0}
                </span>
                <span className="text-slate-400">
                  Use Add Seats in table
                </span>
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition hover:from-violet-500 hover:to-fuchsia-500 disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          {editingId ? 'Update Event' : 'Create Event'}
        </button>
      </form>

      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#14121F]/90 shadow-xl backdrop-blur-xl">
        <div className="border-b border-white/10 px-6 py-4">
          <h2 className="text-lg font-extrabold text-white">
            Manage Events ({events.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-400">
            Loading events...
          </div>
        ) : events.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            No upcoming events found. Create one above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/[0.04] text-[11px] font-bold uppercase tracking-wider text-slate-400">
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
              <tbody className="divide-y divide-white/10">
                {events.map((eventItem) => (
                  <tr
                    key={eventItem._id}
                    className="transition hover:bg-white/[0.03]"
                  >
                    <td className="px-5 py-4 font-mono text-xs font-bold text-violet-300">
                      {eventItem.eventCode}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-white">{eventItem.name}</p>
                      <p className="text-xs text-slate-400">
                        {eventItem.venue} · {eventItem.category}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-slate-300">
                      {formatDateTime(eventItem.dateTime)}
                    </td>
                    <td className="px-5 py-4 font-bold text-white">
                      {formatCurrency(eventItem.ticketPrice)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          eventItem.availableSeats === 0
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-emerald-500/20 text-emerald-300'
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
                          className="w-20 rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1.5 text-xs text-white outline-none focus:border-violet-500"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddSeats(eventItem._id)}
                          className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-violet-500"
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
                          className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(eventItem._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25"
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
