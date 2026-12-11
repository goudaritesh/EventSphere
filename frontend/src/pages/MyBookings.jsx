import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, ArrowRight, QrCode } from 'lucide-react';
import api from '../services/api';
import AlertBanner from '../components/AlertBanner';
import Tilt3D from '../components/Tilt3D';
import { getApiErrorMessage } from '../utils/apiError';
import { formatCurrency, formatDateTime } from '../utils/formatters';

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
        setError(getApiErrorMessage(err, 'Failed to load your bookings.'));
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
      setError(getApiErrorMessage(err, 'Failed to cancel booking.'));
    } finally {
      setCancellingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/10 bg-gradient-to-r from-[#19142B] via-[#131020] to-[#1D1230] px-6 py-7 text-white shadow-xl sm:px-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Your digital ticket passes, price snapshots, and cancellations.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-violet-100"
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
            <div
              key={item}
              className="h-40 rounded-3xl border border-white/10 bg-white/[0.04] p-6"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.03] p-14 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300">
            <Ticket className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-bold text-white">
              No ticket bookings yet
            </p>
            <p className="text-sm text-slate-400">
              You have not booked any tickets yet. Find an event to attend!
            </p>
          </div>
          <Link
            to="/events"
            className="inline-block rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-violet-600/30 hover:from-violet-500 hover:to-fuchsia-500"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((booking) => {
            const eventInfo = booking.event || {};
            const eventStarted =
              eventInfo.dateTime &&
              new Date(eventInfo.dateTime) <= new Date();
            const canCancel =
              booking.status === 'confirmed' && !eventStarted;

            return (
              <Tilt3D key={booking._id} intensity={4}>
                <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#14121F]/90 shadow-xl backdrop-blur-xl sm:flex-row">
                  <div className="flex-1 space-y-3 p-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold uppercase tracking-wide ${
                          booking.status === 'confirmed'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            booking.status === 'confirmed'
                              ? 'bg-emerald-400'
                              : 'bg-slate-400'
                          }`}
                        />
                        {booking.status}
                      </span>
                      {eventInfo.eventCode && (
                        <span className="rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-xs font-semibold text-violet-300">
                          #{eventInfo.eventCode}
                        </span>
                      )}
                    </div>

                    <h2 className="text-xl font-extrabold text-white">
                      {eventInfo.name || 'Event'}
                    </h2>

                    <div className="flex flex-wrap gap-4 text-sm text-slate-300">
                      {eventInfo.venue && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-violet-400" />
                          {eventInfo.venue}
                        </span>
                      )}
                      {eventInfo.dateTime && (
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-violet-400" />
                          {formatDateTime(eventInfo.dateTime)}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                        <Ticket className="h-4 w-4 text-fuchsia-400" />
                        {booking.tickets}{' '}
                        {booking.tickets === 1 ? 'ticket' : 'tickets'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">
                      Booked on {formatDateTime(booking.bookedAt)} · ID:{' '}
                      <span className="font-mono text-slate-400">
                        {booking._id}
                      </span>
                    </p>
                  </div>

                  <div className="relative flex items-center justify-between gap-4 border-t border-dashed border-white/15 bg-white/[0.03] p-6 sm:w-64 sm:flex-col sm:items-end sm:justify-between sm:border-l sm:border-t-0">
                    <div className="flex w-full items-center justify-between sm:flex-col sm:items-end sm:gap-2">
                      <div className="text-left sm:text-right">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Total Paid
                        </p>
                        <p className="text-2xl font-extrabold text-white">
                          {formatCurrency(booking.totalPrice)}
                        </p>
                      </div>

                      <div className="hidden sm:flex items-center gap-2 rounded-xl border border-white/10 bg-white/95 px-2.5 py-1.5 text-slate-900">
                        <QrCode className="h-5 w-5" />
                        <div className="flex h-4 items-center gap-0.5">
                          {[2, 1, 2, 1, 3, 1, 2].map((w, idx) => (
                            <span
                              key={idx}
                              className="h-full bg-slate-900"
                              style={{ width: `${w * 1.5}px` }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {canCancel ? (
                      <button
                        type="button"
                        disabled={cancellingId === booking._id}
                        onClick={() => handleCancel(booking._id)}
                        className="w-auto sm:w-full rounded-xl border border-rose-400/30 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-60"
                      >
                        {cancellingId === booking._id
                          ? 'Cancelling...'
                          : 'Cancel Booking'}
                      </button>
                    ) : (
                      <p className="text-[11px] font-medium text-slate-400 sm:text-right">
                        {booking.status === 'cancelled'
                          ? 'This booking has been cancelled.'
                          : 'Event has started; cancellation unavailable.'}
                      </p>
                    )}
                  </div>
                </div>
              </Tilt3D>
            );
          })}
        </div>
      )}
    </div>
  );
}
