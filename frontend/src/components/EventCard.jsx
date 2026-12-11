import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowRight, Sparkles } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const CATEGORY_THEMES = {
  Concert: {
    banner: 'from-rose-500 via-fuchsia-600 to-purple-700',
    badge: 'bg-rose-50 text-rose-700 border-rose-200/60',
  },
  Conference: {
    banner: 'from-indigo-600 via-blue-600 to-cyan-600',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200/60',
  },
  Sports: {
    banner: 'from-emerald-500 via-teal-600 to-cyan-700',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/60',
  },
  Theatre: {
    banner: 'from-amber-500 via-orange-600 to-rose-600',
    badge: 'bg-amber-50 text-amber-700 border-amber-200/60',
  },
  Technology: {
    banner: 'from-violet-600 via-indigo-600 to-sky-600',
    badge: 'bg-violet-50 text-violet-700 border-violet-200/60',
  },
  Other: {
    banner: 'from-slate-700 via-indigo-700 to-slate-900',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export default function EventCard({ event }) {
  const isSoldOut = event.availableSeats <= 0;
  const hasStarted = new Date(event.dateTime) <= new Date();
  const isLowSeats = !isSoldOut && event.availableSeats <= 10;
  const theme = CATEGORY_THEMES[event.category] || CATEGORY_THEMES.Other;

  const eventDate = event.dateTime ? new Date(event.dateTime) : null;
  const monthLabel = eventDate
    ? eventDate.toLocaleString('en-US', { month: 'short' }).toUpperCase()
    : '';
  const dayLabel = eventDate ? eventDate.getDate() : '';

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-500/10">
      <div>
        <div
          className={`relative h-28 bg-gradient-to-br ${theme.banner} p-5 text-white`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              <Sparkles className="h-3 w-3" />
              {event.category}
            </span>
            {eventDate && (
              <div className="flex flex-col items-center rounded-xl bg-white px-2.5 py-1.5 text-center shadow-sm">
                <span className="text-[10px] font-bold tracking-wider text-indigo-600">
                  {monthLabel}
                </span>
                <span className="text-sm font-extrabold leading-none text-slate-900">
                  {dayLabel}
                </span>
              </div>
            )}
          </div>
          <p className="mt-3 font-mono text-[11px] font-semibold tracking-widest text-white/80">
            #{event.eventCode}
          </p>
        </div>

        <div className="space-y-4 p-6 pb-4">
          <h2 className="text-lg font-extrabold leading-snug text-slate-900 line-clamp-2 group-hover:text-indigo-700 transition-colors">
            {event.name}
          </h2>

          <div className="space-y-2.5 text-sm text-slate-600">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                <MapPin className="h-3.5 w-3.5" />
              </span>
              <span className="truncate font-medium">{event.venue}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
              </span>
              <span>{formatDateTime(event.dateTime)}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                <Users className="h-3.5 w-3.5" />
              </span>
              {isSoldOut ? (
                <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-700">
                  Sold out
                </span>
              ) : isLowSeats ? (
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                  Only {event.availableSeats} seats left
                </span>
              ) : (
                <span className="text-slate-700">
                  <strong className="font-bold text-slate-900">
                    {event.availableSeats}
                  </strong>{' '}
                  seats available
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-6 mb-6 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Per Ticket
          </p>
          <p className="text-xl font-extrabold text-slate-900">
            {formatCurrency(event.ticketPrice)}
          </p>
        </div>

        <Link
          to={`/events/${event._id}`}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
            hasStarted || isSoldOut
              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              : 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25 hover:from-indigo-700 hover:to-violet-700'
          }`}
        >
          <span>
            {hasStarted ? 'View Details' : isSoldOut ? 'Sold Out' : 'Book Now'}
          </span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}
