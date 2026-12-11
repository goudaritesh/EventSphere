import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center space-y-4">
      <h1 className="text-5xl font-extrabold text-slate-900">404</h1>
      <p className="text-slate-600">
        The page you are looking for was not found.
      </p>
      <Link
        to="/events"
        className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
      >
        Browse Upcoming Events
      </Link>
    </div>
  );
}
