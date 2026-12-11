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
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {bookings.map((booking) => {
            const eventInfo = booking.event || {};
            const eventStarted =
              eventInfo.dateTime &&
              new Date(eventInfo.dateTime) <= new Date();
            const canCancel =
              booking.status === 'confirmed' && !eventStarted;

            return (
              <article
                key={booking._id}
                className="flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-slate-900/5"
              >
                <div className="relative h-44 w-full overflow-hidden bg-slate-900">
                  <EventImage
                    event={eventInfo}
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/15" />

                  <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide shadow-sm backdrop-blur-sm ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-500/90 text-white'
                          : 'bg-slate-900/80 text-slate-200'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          booking.status === 'confirmed'
                            ? 'bg-white'
                            : 'bg-slate-400'
                        }`}
                      />
                      {booking.status}
                    </span>

                    {eventInfo.eventCode && (
                      <span className="rounded-lg bg-slate-950/75 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-100 backdrop-blur-sm">
                        #{eventInfo.eventCode}
                      </span>
                    )}
                  </div>

                  <div className="absolute inset-x-4 bottom-3.5">
                    <h2 className="text-lg font-extrabold leading-snug text-white line-clamp-2 drop-shadow-sm">
                      {eventInfo.name || 'Event'}
                    </h2>
                  </div>
                </div>

                <div className="flex-1 space-y-3 p-5">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    {eventInfo.venue && (
                      <div className="col-span-2 flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2 text-slate-700">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                        <span className="font-semibold line-clamp-1">
                          {eventInfo.venue}
                        </span>
                      </div>
                    )}

                    {eventInfo.dateTime && (
                      <div className="rounded-xl bg-slate-50 px-3 py-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Event Date
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 font-semibold text-slate-800">
                          <Calendar className="h-3 w-3 shrink-0 text-indigo-600" />
                          <span className="truncate">
                            {formatDateTime(eventInfo.dateTime)}
                          </span>
                        </p>
                      </div>
                    )}

                    <div className="rounded-xl bg-slate-50 px-3 py-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Tickets
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 font-semibold text-slate-800">
                        <Ticket className="h-3 w-3 shrink-0 text-indigo-600" />
                        <span>
                          {booking.tickets}{' '}
                          {booking.tickets === 1 ? 'ticket' : 'tickets'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Booked on {formatDateTime(booking.bookedAt)}
                  </p>
                </div>

                <div className="relative border-t-2 border-dashed border-slate-200 bg-slate-50/75 p-5 space-y-3.5">
                  <span
                    aria-hidden="true"
                    className="absolute -left-3 -top-3 h-6 w-6 rounded-full border border-slate-200 bg-slate-50"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -right-3 -top-3 h-6 w-6 rounded-full border border-slate-200 bg-slate-50"
                  />

                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Total Paid
                      </p>
                      <p className="text-2xl font-extrabold tabular-nums text-slate-900">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
                        ID: {booking._id}
                      </p>
                    </div>

                    {booking.qrCodeDataUrl ? (
                      <img
                        src={booking.qrCodeDataUrl}
                        alt="Ticket QR Code"
                        className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 bg-white p-1"
                      />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
                        <QrCode className="h-6 w-6 text-indigo-600" />
                        <span className="mt-0.5 text-[9px] font-bold uppercase">
                          Pass
                        </span>
                      </div>
                    )}
                  </div>

                  {booking.status === 'confirmed' && (
                    <div
                      className={`grid gap-2.5 ${
                        booking.qrCodeDataUrl ? 'grid-cols-2' : 'grid-cols-1'
                      }`}
                    >
                      {booking.qrCodeDataUrl && (
                        <a
                          href={booking.qrCodeDataUrl}
                          download={`ticket-${booking._id}.png`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-100"
                        >
                          <Download className="h-3.5 w-3.5 shrink-0" />
                          <span>Download QR</span>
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
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>Send on WhatsApp</span>
                      </a>
                    </div>
                  )}

                  {canCancel ? (
                    <button
                      type="button"
                      disabled={cancellingId === booking._id}
                      onClick={() => handleCancel(booking._id)}
                      className="w-full rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-bold text-rose-700 shadow-sm transition hover:bg-rose-50 disabled:opacity-60"
                    >
                      {cancellingId === booking._id
                        ? 'Cancelling...'
                        : 'Cancel Booking'}
                    </button>
                  ) : (
                    <p className="text-center text-[11px] font-medium text-slate-500">
                      {booking.status === 'cancelled'
                        ? 'This booking has been cancelled.'
                        : 'Event has started; cancellation unavailable.'}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
