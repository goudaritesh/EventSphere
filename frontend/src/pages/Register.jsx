import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Ticket, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';
import Tilt3D from '../components/Tilt3D';
import { getApiErrorMessage } from '../utils/apiError';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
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
    setLoading(true);

    try {
      await register(form);
      navigate('/login', {
        state: { message: 'Registration successful. Please log in.' },
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[76vh] max-w-5xl items-center justify-center">
      <Tilt3D intensity={5} className="w-full">
        <div className="grid w-full overflow-hidden rounded-3xl border border-white/15 bg-[#14121F]/90 shadow-2xl backdrop-blur-2xl md:grid-cols-2">
          <div className="hidden flex-col justify-between bg-gradient-to-br from-fuchsia-700/75 via-violet-800/75 to-[#110E1D] p-10 text-white md:flex">
            <div className="flex items-center gap-2.5 text-lg font-extrabold">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
                <Ticket className="h-5 w-5" />
              </span>
              <span>EventSphere</span>
            </div>

            <div className="space-y-4">
              <h2 className="text-3xl font-extrabold leading-tight">
                Create your free pass to live events everywhere.
              </h2>
              <p className="text-sm text-indigo-100/85">
                Join attendees discovering concerts, workshops, and tournaments
                with zero booking surprises.
              </p>
              <ul className="space-y-2.5 pt-2 text-xs font-medium text-indigo-100">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  One-click ticket cancellation before event start
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  Full booking history with preserved price snapshots
                </li>
              </ul>
            </div>

            <p className="text-xs text-violet-200/70">
              Takes less than 30 seconds
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-8 sm:p-10">
            <div className="space-y-1">
              <h1 className="text-2xl font-extrabold text-white">
                Create Account
              </h1>
              <p className="text-sm text-slate-400">
                Join EventSphere and book tickets for upcoming events.
              </p>
            </div>

            <AlertBanner variant="error" message={error} />

            <div className="space-y-1.5">
              <label
                htmlFor="name"
                className="block text-sm font-semibold text-slate-300"
              >
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={handleChange}
                  required
                  placeholder="Ritesh Kumar"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.05] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-500 focus:bg-white/[0.08]"
                />
              </div>
            </div>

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
                  minLength={8}
                  value={form.password}
                  onChange={handleChange}
                  required
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.05] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-500 focus:bg-white/[0.08]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/30 transition hover:from-violet-500 hover:to-fuchsia-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Creating account...' : 'Register'}
            </button>

            <p className="text-center text-sm text-slate-400">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-bold text-violet-400 hover:text-violet-300"
              >
                Login
              </Link>
            </p>
          </form>
        </div>
      </Tilt3D>
    </div>
  );
}
