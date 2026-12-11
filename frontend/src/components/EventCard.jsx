import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowRight } from 'lucide-react';
import Tilt3D from './Tilt3D';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const CATEGORY_ART = {
  Concert: 'from-rose-600/90 via-fuchsia-700/85 to-purple-900',
  Conference: 'from-indigo-600/90 via-violet-700/85 to-slate-900',
  Sports: 'from-emerald-600/90 via-teal-700/85 to-cyan-950',
  Theatre: 'from-amber-600/90 via-orange-700/85 to-rose-950',
  Technology: 'from-sky-600/90 via-indigo-700/85 to-violet-950',
  Other: 'from-slate-700/90 via-violet-800/85 to-slate-950',
};

export default function EventCard({ event }) {
  const isSoldOut = event.availableSeats <= 0;
  const hasStarted = new Date(event.dateTime) <= new Date();
  const isLowSeats = !isSoldOut && event.availableSeats <= 10;
  const artGradient = CATEGORY_ART[event.category] || CATEGORY_ART.Other;

  const eventDate = event.dateTime ? new Date(event.dateTime) : null;
  const monthLabel = eventDate
    ? eventDate.toLocaleString('en-US', { month: 'short' })
    : '';
  const dayLabel = eventDate ? eventDate.getDate() : '';

  const capacityBarPercent = isSoldOut
    ? 0
    : Math.min(100, Math.max(12, Math.round((event.availableSeats / 150) * 100)));

  return (
    <Tilt3D intensity={8}>
      <article className="group flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#14121F]/90 p-3 shadow-xl shadow-black/30 backdrop-blur-xl transition-colors hover:border-violet-400/40">
        <div>
          <div
            className={`relative h-44 overflow-hidden rounded-2xl bg-gradient-to-br ${artGradient} p-4`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/15 blur-2xl transition-transform duration-500 group-hover:scale-125"
            />

            <div className="relative z-10 flex items-start justify-between">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-md ${
                  hasStarted
                    ? 'bg-slate-900/70 text-slate-300'
                    : isSoldOut
                      ? 'bg-rose-500/80 text-white'
                      : 'bg-emerald-500/90 text-slate-950'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {hasStarted
                  ? 'Ended'
                  : isSoldOut
                    ? 'Sold Out'
                    : 'Live • Selling'}
              </span>

              {eventDate && (
                <div className="flex h-12 w-12 flex-col items-center justify-center rounded-full bg-white/95 text-center shadow-lg">
                  <span className="text-xs font-extrabold leading-none text-slate-900">
                    {dayLabel}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-violet-700">
                    {monthLabel}
                  </span>
                </div>
              )}
            </div>

            <div className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-between gap-2 rounded-2xl border border-white/20 bg-black/45 px-3.5 py-2.5 backdrop-blur-md">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-violet-300">
                  {event.category} · #{event.eventCode}
                </p>
                <p className="truncate text-xs font-semibold text-white">
                  {event.venue}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-slate-950 shadow">
                {formatCurrency(event.ticketPrice)}
              </span>
            </div>
          </div>

          <div className="space-y-3 px-2.5 pt-4 pb-3">
            <h2 className="text-lg font-extrabold leading-snug text-white line-clamp-2 group-hover:text-violet-300 transition-colors">
              {event.name}
            </h2>

            <div className="space-y-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-violet-400" />
                <span className="truncate">{event.venue}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-violet-400" />
                <span>{formatDateTime(event.dateTime)}</span>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-400">
                  <Users className="h-3.5 w-3.5 text-violet-400" />
                  {isSoldOut ? (
                    <span className="font-bold text-rose-400">Sold out</span>
                  ) : isLowSeats ? (
                    <span className="font-bold text-amber-300">
                      Only {event.availableSeats} seats left
                    </span>
                  ) : (
                    <span>
                      <strong className="text-white">
                        {event.availableSeats}
                      </strong>{' '}
                      seats left
                    </span>
                  )}
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  {event.eventCode}
                </span>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${
                    isSoldOut
                      ? 'from-rose-500 to-rose-600'
                      : 'from-violet-500 via-fuchsia-500 to-pink-500'
                  }`}
                  style={{ width: `${capacityBarPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="px-2.5 pb-2 pt-2">
          <Link
            to={`/events/${event._id}`}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition-all ${
              hasStarted || isSoldOut
                ? 'border border-white/10 bg-white/[0.06] text-slate-300 hover:bg-white/10'
                : 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-600/25 hover:from-violet-500 hover:to-fuchsia-500'
            }`}
          >
            <span>
              {hasStarted ? 'View Details' : isSoldOut ? 'Sold Out' : 'Get a Ticket'}
            </span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </article>
    </Tilt3D>
  );
}
