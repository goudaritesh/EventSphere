import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, ArrowRight } from 'lucide-react';
import api from '../services/api';
import AlertBanner from '../components/AlertBanner';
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
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-900 to-indigo-900 px-6 py-7 text-white shadow-md sm:px-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-indigo-100/85">
            Your event passes, price snapshots, and upcoming cancellations.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-indigo-50"
        >
          <span>Browse Events</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <AlertBanner variant="success" message={successMessage} />
      <AlertBanner variant="error" message={error} />

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2].map((item) => (
            <div key={item} className="h-36 rounded-2xl bg-white p-6" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-14 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Ticket className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-bold text-slate-900">
              No ticket bookings yet
            </p>
            <p className="text-sm text-slate-500">
              You have not booked any tickets yet. Find an event to attend!
            </p>
          </div>
          <Link
            to="/events"
            className="inline-block rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:from-indigo-700 hover:to-violet-700"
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
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition hover:shadow-md sm:flex-row"
              >
                <div className="flex-1 space-y-2.5 p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold uppercase tracking-wide ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          booking.status === 'confirmed'
                            ? 'bg-emerald-500'
                            : 'bg-slate-400'
                        }`}
                      />
                      {booking.status}
                    </span>
                    {eventInfo.eventCode && (
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600">
                        #{eventInfo.eventCode}
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-extrabold text-slate-900">
                    {eventInfo.name || 'Event'}
                  </h2>

                  <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                    {eventInfo.venue && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-indigo-500" />
                        {eventInfo.venue}
                      </span>
                    )}
                    {eventInfo.dateTime && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-indigo-500" />
                        {formatDateTime(eventInfo.dateTime)}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                      <Ticket className="h-4 w-4 text-indigo-500" />
                      {booking.tickets}{' '}
                      {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">
                    Booked on {formatDateTime(booking.bookedAt)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-dashed border-slate-200 bg-slate-50/70 p-6 sm:w-56 sm:flex-col sm:items-end sm:justify-center sm:border-l sm:border-t-0">
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Total Paid
                    </p>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking._id}
                      onClick={() => handleCancel(booking._id)}
                      className="rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-bold text-red-700 shadow-sm transition hover:bg-red-50 disabled:opacity-60"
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
