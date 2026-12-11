import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center space-y-4">
      <h1 className="text-5xl font-extrabold text-white">404</h1>
      <p className="text-slate-400">
        The page you are looking for was not found.
      </p>
      <Link
        to="/events"
        className="rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-violet-600/30 hover:from-violet-500 hover:to-fuchsia-500"
      >
        Browse Upcoming Events
      </Link>
    </div>
  );
}
