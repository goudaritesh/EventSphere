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
  Download,
  MessageCircle,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';
import EventImage from '../components/EventImage';
import { getApiErrorMessage } from '../utils/apiError';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { buildWhatsAppShareUrl } from '../utils/whatsapp';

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
  const [confirmedBooking, setConfirmedBooking] = useState(null);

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
        <div className="h-5 w-40 rounded bg-slate-200" />
        <div className="h-72 rounded-2xl bg-white border border-slate-200" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center space-y-4">
        <p className="text-rose-700 font-semibold">
          {error || 'Event not found.'}
        </p>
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
      setConfirmedBooking(response.data.booking || null);
      setTickets(1);
      setSuccessMessage(
        response.data.message ||
          'Booking confirmed! Tickets booked successfully.'
      );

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
    <div className="w-full space-y-6">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Upcoming Events
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="relative h-60 sm:h-72 overflow-hidden bg-slate-900 text-white">
            <EventImage
              event={event}
              priority
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-slate-950/20" />
            <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-500/85 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                  <Tag className="h-3.5 w-3.5" />
                  {event.category}
                </span>
                <span className="rounded-md bg-slate-950/75 px-2.5 py-1 font-mono text-xs font-semibold text-slate-100 backdrop-blur-sm">
                  #{event.eventCode}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight drop-shadow-sm">
                {event.name}
              </h1>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 sm:p-8">
            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Venue
                </p>
                <p className="mt-0.5 font-bold text-slate-900">{event.venue}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Calendar className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Date & Time
                </p>
                <p className="mt-0.5 font-bold text-slate-900">
                  {formatDateTime(event.dateTime)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Available Seats
                </p>
                <p className="mt-0.5 font-bold tabular-nums text-slate-900">
                  {event.availableSeats} remaining
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 font-bold">
                ₹
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Ticket Price
                </p>
                <p className="mt-0.5 text-xl font-extrabold tabular-nums text-slate-900">
                  {formatCurrency(event.ticketPrice)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="h-fit lg:sticky lg:top-24">
          {user?.role === 'admin' ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                Admin Preview Mode
              </h2>
              <p className="text-sm text-slate-600">
                Administrators manage events and seat inventory from the Admin
                Dashboard.
              </p>
              <Link
                to="/admin"
                className="inline-flex w-full items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-600"
              >
                Open Admin Dashboard
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleBook}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
            >
              <div className="space-y-1 border-b border-slate-100 pb-4">
                <h2 className="text-lg font-extrabold text-slate-900">
                  Reserve Tickets
                </h2>
                <p className="text-xs text-slate-500">
                  Instant confirmation & locked-in ticket pricing.
                </p>
              </div>

              {successMessage && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800 space-y-2">
                  <div className="flex items-center gap-1.5 font-bold">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{successMessage}</span>
                  </div>
                  {confirmedBooking?.qrCodeDataUrl && (
                    <div className="flex flex-col items-center rounded-lg border border-emerald-200 bg-white p-3 space-y-2">
                      <img
                        src={confirmedBooking.qrCodeDataUrl}
                        alt="Ticket QR Code"
                        className="h-32 w-32"
                      />
                      <span className="font-mono text-[10px] text-slate-500">
                        ID: {confirmedBooking._id}
                      </span>
                      <a
                        href={confirmedBooking.qrCodeDataUrl}
                        download={`ticket-${confirmedBooking._id}.png`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100"
                      >
                        <Download className="h-3 w-3" />
                        Download QR PNG
                      </a>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {confirmedBooking?.notifications && (
                      <p className="text-[11px] text-emerald-700">
                        Email:{' '}
                        {confirmedBooking.notifications.email?.sent
                          ? 'Confirmation sent'
                          : 'Confirmation pending'}
                      </p>
                    )}
                    {confirmedBooking && (
                      <a
                        href={
                          confirmedBooking.notifications?.whatsappShareUrl ||
                          buildWhatsAppShareUrl({
                            whatsappNumber: user?.whatsappNumber,
                            userName: user?.name,
                            booking: confirmedBooking,
                            event,
                          })
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Send Ticket on WhatsApp
                      </a>
                    )}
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
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 disabled:opacity-40"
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
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-center text-base font-bold tabular-nums text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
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
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>
                    {formatCurrency(event.ticketPrice)} ×{' '}
                    {Number.isFinite(parsedTickets) && parsedTickets > 0
                      ? parsedTickets
                      : 0}
                  </span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {formatCurrency(
                      (Number.isFinite(parsedTickets) && parsedTickets > 0
                        ? parsedTickets
                        : 0) * event.ticketPrice
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                  <span className="font-bold text-slate-900">Total</span>
                  <span className="text-2xl font-extrabold tabular-nums text-indigo-600">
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
                className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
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
          )}
        </div>
      </div>
    </div>
  );
}
