import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowRight } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function EventCard({ event }) {
  const isSoldOut = event.availableSeats <= 0;
  const hasStarted = new Date(event.dateTime) <= new Date();

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            {event.category}
          </span>
          <span className="font-mono text-xs font-medium text-slate-500">
            {event.eventCode}
          </span>
        </div>

        <div>
          <h2 className="text-lg font-bold text-slate-900 line-clamp-2">
            {event.name}
          </h2>
        </div>

        <div className="space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{formatDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400" />
            <span>
              {isSoldOut ? (
                <span className="font-semibold text-red-600">Sold out</span>
              ) : (
                <span>
                  <strong>{event.availableSeats}</strong> seats available
                </span>
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <p className="text-xs text-slate-500">Price per ticket</p>
          <p className="text-lg font-bold text-slate-900">
            {formatCurrency(event.ticketPrice)}
          </p>
        </div>

        <Link
          to={`/events/${event._id}`}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            hasStarted || isSoldOut
              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              : 'bg-indigo-600 text-white hover:bg-indigo-700'
          }`}
        >
          <span>{hasStarted ? 'View Details' : isSoldOut ? 'Sold Out' : 'Book'}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
