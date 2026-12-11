import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Calendar, MapPin, Tag, Users, ArrowLeft, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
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
      <div className="py-16 text-center text-slate-500">
        Loading event details...
      </div>
    );
  }

  if (!event) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center space-y-4">
        <p className="text-red-700 font-medium">{error || 'Event not found.'}</p>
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
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Upcoming Events
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Tag className="h-3.5 w-3.5" />
              {event.category}
            </span>
            <span className="font-mono text-xs font-semibold text-slate-500">
              Code: {event.eventCode}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {event.name}
          </h1>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 pt-5 text-sm text-slate-700">
            <div className="flex items-start gap-2.5">
              <MapPin className="h-5 w-5 text-indigo-500 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Venue</p>
                <p className="font-medium">{event.venue}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Calendar className="h-5 w-5 text-indigo-500 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Date & Time</p>
                <p className="font-medium">{formatDateTime(event.dateTime)}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Users className="h-5 w-5 text-indigo-500 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Available Seats</p>
                <p className="font-medium">{event.availableSeats}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500">Ticket Price</p>
              <p className="text-lg font-bold text-slate-900">
                {formatCurrency(event.ticketPrice)}
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleBook}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 h-fit"
        >
          <h2 className="text-lg font-bold text-slate-900">Reserve Tickets</h2>

          {successMessage && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-4 w-4" />
                <span>{successMessage}</span>
              </div>
              <Link
                to="/my-bookings"
                className="block text-xs font-semibold text-emerald-700 underline"
              >
                View in My Bookings
              </Link>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="tickets"
              className="block text-sm font-medium text-slate-700"
            >
              Number of Tickets
            </label>
            <input
              id="tickets"
              type="number"
              min={1}
              max={Math.max(1, event.availableSeats)}
              step={1}
              value={tickets}
              disabled={hasStarted || isSoldOut}
              onChange={(e) => setTickets(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 disabled:bg-slate-100"
            />
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
            <span className="text-slate-600">Total Price</span>
            <span className="text-xl font-bold text-slate-900">
              {formatCurrency(
                (Number.isFinite(parsedTickets) && parsedTickets > 0
                  ? parsedTickets
                  : 0) * event.ticketPrice
              )}
            </span>
          </div>

          <button
            type="submit"
            disabled={isDisabled}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
          >
            {buttonLabel}
          </button>

          {!user && !hasStarted && !isSoldOut && (
            <p className="text-xs text-center text-slate-500">
              You&apos;ll be asked to log in before confirming.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
