import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  Ticket,
  ArrowRight,
  QrCode,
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

export default function MyBookings() {
  const { user } = useAuth();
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
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-900 bg-craft-grid px-6 py-7 text-white shadow-md sm:px-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Your confirmed ticket passes, booking-time price snapshots, and
            cancellations.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-slate-100"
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
              className="h-40 rounded-2xl border border-slate-200 bg-white p-6"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Ticket className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-bold text-slate-900">
              No ticket bookings yet
            </p>
            <p className="text-sm text-slate-500">
              You have not booked any tickets yet. Explore upcoming events to
              reserve your seat.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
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
                className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md sm:flex-row"
              >
                <div className="flex-1 p-6 flex flex-col sm:flex-row gap-4">
                  <div className="h-32 w-full sm:h-28 sm:w-36 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    <EventImage
                      event={eventInfo}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold uppercase tracking-wide ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'
                          : 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200'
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
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                        #{eventInfo.eventCode}
                      </span>
                    )}
                  </div>

                  <h2 className="text-xl font-bold text-slate-900">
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
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                      <Ticket className="h-4 w-4 text-indigo-600" />
                      {booking.tickets}{' '}
                      {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500">
                    Booked on {formatDateTime(booking.bookedAt)} · ID:{' '}
                    <span className="font-mono text-slate-600">
                      {booking._id}
                    </span>
                  </p>
                  </div>
                </div>

                <div className="relative flex items-center justify-between gap-4 border-t border-dashed border-slate-200 bg-slate-50/70 p-6 sm:w-64 sm:flex-col sm:items-end sm:justify-between sm:border-l sm:border-t-0">
                  <div className="flex w-full items-center justify-between sm:flex-col sm:items-end sm:gap-2.5">
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Total Paid
                      </p>
                      <p className="text-2xl font-extrabold tabular-nums text-slate-900">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                    </div>

                    {booking.qrCodeDataUrl ? (
                      <img
                        src={booking.qrCodeDataUrl}
                        alt="Ticket QR Code"
                        className="hidden sm:block h-20 w-20 rounded-lg border border-slate-200 bg-white p-1"
                      />
                    ) : (
                      <div className="hidden sm:flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-slate-800">
                        <QrCode className="h-4 w-4 text-indigo-600" />
                        <div className="flex h-4 items-center gap-0.5">
                          {[2, 1, 2, 1, 3, 1, 2].map((w, idx) => (
                            <span
                              key={idx}
                              className="h-full bg-slate-800"
                              style={{ width: `${w * 1.5}px` }}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {booking.status === 'confirmed' && (
                    <div className="flex w-full flex-wrap items-center justify-end gap-2">
                      {booking.qrCodeDataUrl && (
                        <a
                          href={booking.qrCodeDataUrl}
                          download={`ticket-${booking._id}.png`}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 shadow-sm transition hover:bg-slate-100"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download QR
                        </a>
                      )}
                      <a
                        href={buildWhatsAppShareUrl({
                          whatsappNumber: user?.whatsappNumber,
                          userName: user?.name,
                          booking,
                          event: eventInfo,
                        })}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Send on WhatsApp
                      </a>
                    </div>
                  )}

                  {canCancel ? (
                    <button
                      type="button"
                      disabled={cancellingId === booking._id}
                      onClick={() => handleCancel(booking._id)}
                      className="w-auto sm:w-full rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700 shadow-sm transition hover:bg-rose-50 disabled:opacity-60"
                    >
                      {cancellingId === booking._id
                        ? 'Cancelling...'
                        : 'Cancel Booking'}
                    </button>
                  ) : (
                    <p className="text-[11px] font-medium text-slate-500 sm:text-right">
                      {booking.status === 'cancelled'
                        ? 'This booking has been cancelled.'
                        : 'Event has started; cancellation unavailable.'}
                    </p>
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
