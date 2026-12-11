import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, Ticket, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';
import Tilt3D from '../components/Tilt3D';
import { getApiErrorMessage } from '../utils/apiError';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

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
      <Tilt3D intensity={5} className="w-full">
        <div className="grid w-full overflow-hidden rounded-3xl border border-white/15 bg-[#14121F]/90 shadow-2xl backdrop-blur-2xl md:grid-cols-2">
          <div className="hidden flex-col justify-between bg-gradient-to-br from-violet-700/80 via-fuchsia-800/70 to-[#110E1D] p-10 text-white md:flex">
            <div className="flex items-center gap-2.5 text-lg font-extrabold">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
                <Ticket className="h-5 w-5" />
              </span>
              <span>EventSphere</span>
            </div>

            <div className="space-y-4">
              <h2 className="text-3xl font-extrabold leading-tight">
                Your front-row pass to unforgettable live events.
              </h2>
              <p className="text-sm text-indigo-100/85">
                Sign in to reserve seats in real time, access digital ticket
                stubs, and cancel upcoming passes effortlessly.
              </p>
              <ul className="space-y-2.5 pt-2 text-xs font-medium text-indigo-100">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  Instant booking confirmation & locked pricing
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  Concurrency-safe real-time seat tracking
                </li>
              </ul>
            </div>

            <p className="text-xs text-violet-200/70">
              Secure JWT-authenticated platform
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-8 sm:p-10">
            <div className="space-y-1">
              <h1 className="text-2xl font-extrabold text-white">
                Welcome Back
              </h1>
              <p className="text-sm text-slate-400">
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
                  className="text-xs font-bold text-violet-300 underline hover:text-white"
                >
                  Verify email with OTP →
                </Link>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-sm font-semibold text-slate-300"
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
                  className="w-full rounded-xl border border-white/10 bg-white/[0.05] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-500 focus:bg-white/[0.08]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-slate-300"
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
                  className="w-full rounded-xl border border-white/10 bg-white/[0.05] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-500 focus:bg-white/[0.08]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/30 transition hover:from-violet-500 hover:to-fuchsia-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>

            <p className="text-center text-sm text-slate-400">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="font-bold text-violet-400 hover:text-violet-300"
              >
                Register
              </Link>
            </p>
          </form>
        </div>
      </Tilt3D>
    </div>
  );
}
