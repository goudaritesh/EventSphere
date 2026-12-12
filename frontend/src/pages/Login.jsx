import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, Ticket, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';
import { getApiErrorMessage } from '../utils/apiError';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const preload = () => {
      import('./Events').catch(() => {});
    };
    const timerId = setTimeout(preload, 300);
    return () => clearTimeout(timerId);
  }, []);

  const [form, setForm] = useState({
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    setForm((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNeedsVerification(false);
    setLoading(true);

    try {
      const loggedInUser = await login(form);
      if (loggedInUser.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/events');
      }
    } catch (err) {
      if (err?.response?.status === 403) {
        setNeedsVerification(true);
      }
      setError(getApiErrorMessage(err, 'Invalid credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[76vh] max-w-5xl items-center justify-center">
      <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg md:grid-cols-2">
        <div className="hidden flex-col justify-between bg-slate-900 bg-craft-grid p-10 text-white md:flex">
          <div className="flex items-center gap-2.5 text-lg font-extrabold">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Ticket className="h-5 w-5" />
            </span>
            <span>EventSphere</span>
          </div>

          <div className="space-y-4">
            <h2 className="text-3xl font-extrabold leading-tight">
              Reliable ticketing built with precision.
            </h2>
            <p className="text-sm text-slate-300">
              Sign in to book seats in real time, access your digital passes,
              and manage upcoming event cancellations.
            </p>
            <ul className="space-y-2.5 pt-2 text-xs font-medium text-slate-200">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Instant booking confirmation & locked pricing
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Concurrency-safe real-time seat tracking
              </li>
            </ul>
          </div>

          <p className="text-xs text-slate-400">
            JWT-authenticated · Role-based access
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-8 sm:p-10">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-slate-900">
              Welcome Back
            </h1>
            <p className="text-sm text-slate-500">
              Log in to manage your EventSphere tickets.
            </p>
          </div>

          <AlertBanner variant="success" message={location.state?.message} />
          <AlertBanner variant="error" message={error} />
          {needsVerification && (
            <div className="text-right">
              <Link
                to="/register"
                state={{ pendingEmail: form.email }}
                className="text-xs font-bold text-indigo-600 underline hover:text-indigo-700"
              >
                Verify email with OTP →
              </Link>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-sm font-semibold text-slate-700"
            >
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                required
                placeholder="ritesh@example.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="block text-sm font-semibold text-slate-700"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="password"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                required
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Reviewer Quick Fill (Verified Demo Accounts)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  setForm({
                    email: 'customer@eventsphere.demo',
                    password: 'DemoUser@123',
                  })
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
              >
                Fill Demo Customer
              </button>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    email: 'admin@eventsphere.demo',
                    password: 'DemoAdmin@123',
                  })
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
              >
                Fill Demo Admin
              </button>
            </div>
          </div>

          <p className="text-center text-sm text-slate-500">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-bold text-indigo-600 hover:text-indigo-700"
            >
              Register
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
