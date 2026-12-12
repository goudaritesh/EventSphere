import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowUpRight } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import EventImage from './EventImage';

const CATEGORY_STYLES = {
  Concert: {
    bar: 'bg-rose-500',
    pill: 'bg-rose-50 text-rose-700 ring-rose-200',
  },
  Conference: {
    bar: 'bg-indigo-600',
    pill: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  },
  Sports: {
    bar: 'bg-emerald-600',
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  },
  Theatre: {
    bar: 'bg-amber-500',
    pill: 'bg-amber-50 text-amber-800 ring-amber-200',
  },
  Technology: {
    bar: 'bg-sky-600',
    pill: 'bg-sky-50 text-sky-700 ring-sky-200',
  },
  Other: {
    bar: 'bg-slate-600',
    pill: 'bg-slate-100 text-slate-700 ring-slate-200',
  },
};

export default function EventCard({ event, priority = false }) {
  const isSoldOut = event.availableSeats <= 0;
  const hasStarted = new Date(event.dateTime) <= new Date();
  const isLowSeats = !isSoldOut && event.availableSeats <= 10;
  const style = CATEGORY_STYLES[event.category] || CATEGORY_STYLES.Other;

  const eventDate = event.dateTime ? new Date(event.dateTime) : null;
  const monthLabel = eventDate
    ? eventDate.toLocaleString('en-US', { month: 'short' }).toUpperCase()
    : '';
  const dayLabel = eventDate ? eventDate.getDate() : '';

  const barWidth = isSoldOut
    ? 0
    : Math.min(100, Math.max(10, Math.round((event.availableSeats / 200) * 100)));

  return (
    <article className="event-card-cv group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg hover:shadow-slate-900/5">
      <div>
        <div className="relative h-44 w-full overflow-hidden bg-slate-900">
          <EventImage
            event={event}
            priority={priority}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />

          <div className="absolute inset-x-3.5 top-3.5 flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold shadow-sm ring-1 ring-inset ${style.pill}`}
              >
                {event.category}
              </span>
              <span className="rounded-md bg-slate-950/85 px-2 py-1 font-mono text-[11px] font-semibold text-slate-100">
                #{event.eventCode}
              </span>
            </div>

            {eventDate && (
              <div className="flex shrink-0 flex-col items-center rounded-xl border border-white/25 bg-white/95 px-2.5 py-1 text-center shadow-sm">
                <span className="text-[10px] font-bold tracking-wider text-indigo-600">
                  {monthLabel}
                </span>
                <span className="text-sm font-extrabold leading-tight text-slate-900">
                  {dayLabel}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className={`h-1 w-full ${style.bar}`} />

        <div className="p-5 space-y-4">
          <h2 className="text-lg font-bold leading-snug text-slate-900 line-clamp-2 group-hover:text-indigo-600 transition-colors">
            {event.name}
          </h2>

          <div className="space-y-2 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="truncate font-medium text-slate-700">
                {event.venue}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
              <span>{formatDateTime(event.dateTime)}</span>
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <Users className="h-3.5 w-3.5 text-slate-400" />
                {hasStarted ? (
                  <span className="font-semibold text-slate-500">
                    Event started
                  </span>
                ) : isSoldOut ? (
                  <span className="font-bold text-rose-600">Sold out</span>
                ) : isLowSeats ? (
                  <span className="font-bold text-amber-600">
                    Only {event.availableSeats} seats left
                  </span>
                ) : (
                  <span>
                    <strong className="font-bold text-slate-900">
                      {event.availableSeats}
                    </strong>{' '}
                    seats available
                  </span>
                )}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${
                  isSoldOut ? 'bg-rose-400' : style.bar
                }`}
                style={{ width: `${barWidth}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Ticket Price
          </p>
          <p className="text-xl font-extrabold tabular-nums text-slate-900">
            {formatCurrency(event.ticketPrice)}
          </p>
        </div>

        <Link
          to={`/events/${event._id}`}
          className={`inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
            hasStarted || isSoldOut
              ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              : 'bg-slate-900 text-white shadow-sm hover:bg-indigo-600'
          }`}
        >
          <span>
            {hasStarted ? 'View Details' : isSoldOut ? 'Sold Out' : 'Book'}
          </span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
