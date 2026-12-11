import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import api from '../services/api';
import {
  extractApiError,
  formatCurrency,
  formatDateTime,
} from '../utils/formatters';

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    const fetchBookings = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/bookings/me');
        setBookings(response.data.bookings || []);
      } catch (err) {
        setError(extractApiError(err, 'Failed to load your bookings.'));
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);

  const handleCancel = async (bookingId) => {
    setError('');
    setSuccessMessage('');
    setCancellingId(bookingId);

    try {
      const response = await api.post(`/bookings/${bookingId}/cancel`);
      setBookings((prev) =>
        prev.map((item) =>
          item._id === bookingId
            ? { ...item, status: response.data.booking.status }
            : item
        )
      );
      setSuccessMessage(
        response.data.message || 'Booking cancelled successfully.'
      );
    } catch (err) {
      setError(extractApiError(err, 'Failed to cancel booking.'));
    } finally {
      setCancellingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
          <p className="text-sm text-slate-600">
            Track your confirmed tickets and manage upcoming cancellations.
          </p>
        </div>
        <Link
          to="/events"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Browse Events
        </Link>
      </div>

      {successMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {successMessage}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-slate-500">
          Loading your bookings...
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
          <p className="text-slate-600">You have not booked any tickets yet.</p>
          <Link
            to="/events"
            className="inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventInfo = booking.event || {};
            const eventStarted =
              eventInfo.dateTime &&
              new Date(eventInfo.dateTime) <= new Date();
            const canCancel =
              booking.status === 'confirmed' && !eventStarted;

            return (
              <div
                key={booking._id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {booking.status}
                    </span>
                    {eventInfo.eventCode && (
                      <span className="font-mono text-xs text-slate-500">
                        {eventInfo.eventCode}
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-bold text-slate-900">
                    {eventInfo.name || 'Event'}
                  </h2>

                  <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                    {eventInfo.venue && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        {eventInfo.venue}
                      </span>
                    )}
                    {eventInfo.dateTime && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        {formatDateTime(eventInfo.dateTime)}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <Ticket className="h-4 w-4 text-slate-400" />
                      {booking.tickets}{' '}
                      {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500">
                    Booked on {formatDateTime(booking.bookedAt)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-500">Total Paid</p>
                    <p className="text-xl font-bold text-slate-900">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking._id}
                      onClick={() => handleCancel(booking._id)}
                      className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
                    >
                      {cancellingId === booking._id
                        ? 'Cancelling...'
                        : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
