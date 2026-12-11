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
import Tilt3D from '../components/Tilt3D';
import { getApiErrorMessage } from '../utils/apiError';
import { formatCurrency, formatDateTime } from '../utils/formatters';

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
        setError(getApiErrorMessage(err, 'Failed to load event details.'));
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 animate-pulse">
        <div className="h-5 w-40 rounded bg-white/10" />
        <div className="h-72 rounded-3xl bg-white/[0.05]" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-rose-400/30 bg-rose-500/15 p-8 text-center space-y-4">
        <p className="text-rose-200 font-semibold">{error || 'Event not found.'}</p>
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet-300 hover:text-white"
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
        response.data.message || 'Booking confirmed! Tickets booked successfully.'
      );

      // Best-effort refresh so a GET failure never masks a confirmed booking.
      try {
        const refreshed = await api.get(`/events/${event._id}`);
        if (refreshed.data?.event) {
          setEvent(refreshed.data.event);
        }
      } catch {
        // Optimistic seat decrement above already reflects the confirmed booking.
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to complete booking.'));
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
        className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Upcoming Events
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 overflow-hidden rounded-3xl border border-white/10 bg-[#14121F]/90 shadow-xl backdrop-blur-xl">
          <div className="relative overflow-hidden bg-gradient-to-br from-violet-700/90 via-fuchsia-700/80 to-slate-900 p-6 sm:p-8 text-white space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
                <Tag className="h-3.5 w-3.5" />
                {event.category}
              </span>
              <span className="rounded-lg bg-black/30 px-2.5 py-1 font-mono text-xs font-semibold text-violet-200">
                #{event.eventCode}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              {event.name}
            </h1>
          </div>

          <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 sm:p-8">
            <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Venue
                </p>
                <p className="mt-0.5 font-bold text-white">{event.venue}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
                <Calendar className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Date & Time
                </p>
                <p className="mt-0.5 font-bold text-white">
                  {formatDateTime(event.dateTime)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Available Seats
                </p>
                <p className="mt-0.5 font-bold text-white">
                  {event.availableSeats} remaining
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 font-bold">
                ₹
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Ticket Price
                </p>
                <p className="mt-0.5 text-xl font-extrabold text-white">
                  {formatCurrency(event.ticketPrice)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <Tilt3D intensity={7} className="h-fit lg:sticky lg:top-8">
          {user?.role === 'admin' ? (
            <div className="rounded-3xl border border-white/15 bg-[#14121F]/95 p-6 shadow-2xl backdrop-blur-xl space-y-4">
              <h2 className="text-xl font-extrabold text-white">
                Admin Preview Mode
              </h2>
              <p className="text-sm text-slate-300">
                Administrators manage events and seat inventory from the Admin
                Dashboard.
              </p>
              <Link
                to="/admin"
                className="inline-flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/25 hover:from-violet-500 hover:to-fuchsia-500"
              >
                Open Admin Dashboard
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleBook}
              className="rounded-3xl border border-white/15 bg-[#14121F]/95 p-6 shadow-2xl backdrop-blur-xl space-y-5"
            >
            <div className="space-y-1">
              <h2 className="text-xl font-extrabold text-white">
                Reserve Tickets
              </h2>
              <p className="text-xs text-slate-400">
                Instant confirmation & locked-in ticket pricing.
              </p>
            </div>

            {successMessage && (
              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/15 p-3.5 text-sm text-emerald-200 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{successMessage}</span>
                </div>
                <Link
                  to="/my-bookings"
                  className="inline-block text-xs font-bold text-emerald-300 underline"
                >
                  View in My Bookings →
                </Link>
              </div>
            )}

            <AlertBanner variant="error" message={error} />

            <div className="space-y-2">
              <label
                htmlFor="tickets"
                className="block text-sm font-semibold text-slate-300"
              >
                Number of Tickets
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease tickets"
                  disabled={hasStarted || isSoldOut || parsedTickets <= 1}
                  onClick={() => adjustTickets(-1)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-200 transition hover:bg-white/10 disabled:opacity-40"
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
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-center text-base font-bold text-white outline-none focus:border-violet-500 disabled:opacity-60"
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
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-200 transition hover:bg-white/10 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>
                  {formatCurrency(event.ticketPrice)} ×{' '}
                  {Number.isFinite(parsedTickets) && parsedTickets > 0
                    ? parsedTickets
                    : 0}
                </span>
                <span className="font-semibold text-white">
                  {formatCurrency(
                    (Number.isFinite(parsedTickets) && parsedTickets > 0
                      ? parsedTickets
                      : 0) * event.ticketPrice
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-2">
                <span className="font-bold text-white">Total</span>
                <span className="text-2xl font-extrabold text-violet-300">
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
              className="w-full rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/30 transition hover:from-violet-500 hover:to-fuchsia-500 disabled:cursor-not-allowed disabled:bg-white/10 disabled:from-transparent disabled:to-transparent disabled:text-slate-500 disabled:shadow-none"
            >
              {buttonLabel}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>
                {!user && !hasStarted && !isSoldOut
                  ? "You'll be asked to log in before confirming."
                  : 'Atomic seat lock guarantees zero overselling'}
              </span>
            </div>
            </form>
          )}
        </Tilt3D>
      </div>
    </div>
  );
}
