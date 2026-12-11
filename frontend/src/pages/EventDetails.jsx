import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  Tag,
  Users,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Minus,
  Plus,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';
import {
  extractApiError,
  formatCurrency,
  formatDateTime,
} from '../utils/formatters';

export default function EventDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    const fetchEvent = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get(`/events/${id}`);
        setEvent(response.data.event);
      } catch (err) {
        setError(extractApiError(err, 'Failed to load event details.'));
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 animate-pulse">
        <div className="h-5 w-40 rounded bg-slate-200" />
        <div className="h-64 rounded-3xl bg-slate-200" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-red-200 bg-red-50 p-8 text-center space-y-4">
        <p className="text-red-700 font-semibold">{error || 'Event not found.'}</p>
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Upcoming Events
        </Link>
      </div>
    );
  }

  const hasStarted = new Date(event.dateTime) <= new Date();
  const isSoldOut = event.availableSeats <= 0;
  const isDisabled = hasStarted || isSoldOut || submitting;

  const parsedTickets = Number(tickets);
  const isValidTicketCount =
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= event.availableSeats;

  const adjustTickets = (delta) => {
    const base = Number.isFinite(parsedTickets) ? parsedTickets : 1;
    const next = Math.min(event.availableSeats, Math.max(1, base + delta));
    setTickets(next);
  };

  const handleBook = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!user) {
      navigate('/login', {
        state: { message: 'Please log in to book tickets.' },
      });
      return;
    }

    if (!isValidTicketCount) {
      setError(
        `Please enter a whole number between 1 and ${event.availableSeats}.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post(`/events/${event._id}/book`, {
        tickets: parsedTickets,
      });

      setEvent((prev) => ({
        ...prev,
        availableSeats: prev.availableSeats - parsedTickets,
      }));
      setTickets(1);
      setSuccessMessage(
        response.data.message || 'Tickets booked successfully!'
      );
    } catch (err) {
      setError(extractApiError(err, 'Unable to complete booking.'));
    } finally {
      setSubmitting(false);
    }
  };

  const buttonLabel = hasStarted
    ? 'Event Started'
    : isSoldOut
      ? 'Sold Out'
      : submitting
        ? 'Booking...'
        : 'Book Tickets';

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-white hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Upcoming Events
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm">
          <div className="bg-gradient-to-br from-slate-900 via-indigo-900 to-violet-900 p-6 sm:p-8 text-white space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                <Tag className="h-3.5 w-3.5" />
                {event.category}
              </span>
              <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-100">
                #{event.eventCode}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              {event.name}
            </h1>
          </div>

          <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 sm:p-8">
            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Venue
                </p>
                <p className="mt-0.5 font-bold text-slate-900">{event.venue}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                <Calendar className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Date & Time
                </p>
                <p className="mt-0.5 font-bold text-slate-900">
                  {formatDateTime(event.dateTime)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Available Seats
                </p>
                <p className="mt-0.5 font-bold text-slate-900">
                  {event.availableSeats} remaining
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 font-bold">
                ₹
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Ticket Price
                </p>
                <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                  {formatCurrency(event.ticketPrice)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleBook}
          className="h-fit rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm space-y-5 lg:sticky lg:top-24"
        >
          <div className="space-y-1">
            <h2 className="text-xl font-extrabold text-slate-900">
              Reserve Tickets
            </h2>
            <p className="text-xs text-slate-500">
              Instant confirmation & locked-in ticket pricing.
            </p>
          </div>

          {successMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
              <Link
                to="/my-bookings"
                className="inline-block text-xs font-bold text-emerald-700 underline"
              >
                View in My Bookings →
              </Link>
            </div>
          )}

          <AlertBanner variant="error" message={error} />

          <div className="space-y-2">
            <label
              htmlFor="tickets"
              className="block text-sm font-semibold text-slate-700"
            >
              Number of Tickets
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease tickets"
                disabled={hasStarted || isSoldOut || parsedTickets <= 1}
                onClick={() => adjustTickets(-1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-100 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="tickets"
                type="number"
                min={1}
                max={Math.max(1, event.availableSeats)}
                step={1}
                value={tickets}
                disabled={hasStarted || isSoldOut}
                onChange={(e) => setTickets(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-center text-base font-bold outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200 disabled:opacity-60"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                disabled={
                  hasStarted ||
                  isSoldOut ||
                  parsedTickets >= event.availableSeats
                }
                onClick={() => adjustTickets(1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-100 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2 rounded-2xl bg-slate-50 p-4 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>
                {formatCurrency(event.ticketPrice)} ×{' '}
                {Number.isFinite(parsedTickets) && parsedTickets > 0
                  ? parsedTickets
                  : 0}
              </span>
              <span className="font-semibold text-slate-800">
                {formatCurrency(
                  (Number.isFinite(parsedTickets) && parsedTickets > 0
                    ? parsedTickets
                    : 0) * event.ticketPrice
                )}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2">
              <span className="font-bold text-slate-900">Total</span>
              <span className="text-2xl font-extrabold text-indigo-700">
                {formatCurrency(
                  (Number.isFinite(parsedTickets) && parsedTickets > 0
                    ? parsedTickets
                    : 0) * event.ticketPrice
                )}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={isDisabled}
            className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-700 hover:to-violet-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-500 disabled:shadow-none"
          >
            {buttonLabel}
          </button>

          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>
              {!user && !hasStarted && !isSoldOut
                ? "You'll be asked to log in before confirming."
                : 'Atomic seat lock guarantees zero overselling'}
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
