import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Lock,
  Ticket,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';
import Tilt3D from '../components/Tilt3D';
import { getApiErrorMessage } from '../utils/apiError';

export default function Register() {
  const { register, verifyOtp, resendOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const initialPendingEmail = location.state?.pendingEmail || '';

  const [form, setForm] = useState({
    name: '',
    email: initialPendingEmail,
    password: '',
  });
  const [step, setStep] = useState(initialPendingEmail ? 'otp' : 'register');
  const [pendingEmail, setPendingEmail] = useState(initialPendingEmail);
  const [otp, setOtp] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState(
    initialPendingEmail
      ? 'Enter the verification code sent to your email, or resend a new OTP.'
      : ''
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleChange = (event) => {
    setForm((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleRegisterSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccessMessage('');
    setLoading(true);

    try {
      const data = await register(form);
      if (data?.requiresOtpVerification) {
        setPendingEmail(data.user?.email || form.email);
        setPreviewUrl(data.emailPreviewUrl || '');
        setStep('otp');
        setCooldown(60);
        setSuccessMessage(
          data.message ||
            'Registration successful. Enter the 6-digit OTP sent to your email.'
        );
      } else {
        navigate('/login', {
          state: { message: 'Registration successful. Please log in.' },
        });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    setError('');
    setSuccessMessage('');
    setLoading(true);

    try {
      await verifyOtp({ email: pendingEmail, otp: otp.trim() });
      navigate('/events');
    } catch (err) {
      setError(getApiErrorMessage(err, 'OTP verification failed.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    setSuccessMessage('');
    setLoading(true);

    try {
      const data = await resendOtp({ email: pendingEmail });
      setPreviewUrl(data.emailPreviewUrl || '');
      setCooldown(60);
      setSuccessMessage(
        data.message || 'A new verification OTP has been sent to your email.'
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to resend OTP right now.'));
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
                  Verified email OTP security at signup
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  One-click ticket cancellation before event start
                </li>
              </ul>
            </div>

            <p className="text-xs text-violet-200/70">
              Takes less than 30 seconds
            </p>
          </div>

          {step === 'register' ? (
            <form onSubmit={handleRegisterSubmit} className="space-y-5 p-8 sm:p-10">
              <div className="space-y-1">
                <h1 className="text-2xl font-extrabold text-white">
                  Create Account
                </h1>
                <p className="text-sm text-slate-400">
                  Join EventSphere and verify your email via OTP.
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
                {loading ? 'Sending OTP...' : 'Register'}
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
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-5 p-8 sm:p-10">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/20 px-3 py-1 text-xs font-bold text-violet-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Email Verification
                </span>
                <h1 className="pt-2 text-2xl font-extrabold text-white">
                  Verify Your Email
                </h1>
                <p className="text-sm text-slate-400">
                  Enter the 6-digit code sent to{' '}
                  <strong className="text-white">{pendingEmail}</strong>. Code
                  expires in 5 minutes.
                </p>
              </div>

              <AlertBanner variant="success" message={successMessage} />
              <AlertBanner variant="error" message={error} />
              {previewUrl && (
                <div className="rounded-xl border border-amber-400/30 bg-amber-500/15 px-4 py-2.5 text-xs text-amber-200">
                  SMTP not configured locally —{' '}
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold underline hover:text-white"
                  >
                    Open Ethereal Email Preview
                  </a>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="otp"
                  className="block text-sm font-semibold text-slate-300"
                >
                  Verification Code (OTP)
                </label>
                <input
                  id="otp"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  pattern="\d{6}"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                  placeholder="123456"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-center font-mono text-2xl font-bold tracking-[0.4em] text-white placeholder-slate-600 outline-none transition focus:border-violet-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/30 transition hover:from-violet-500 hover:to-fuchsia-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Verifying...' : 'Verify Email'}
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  disabled={loading || cooldown > 0}
                  onClick={handleResendOtp}
                  className="inline-flex items-center gap-1.5 font-semibold text-violet-300 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep('register');
                    setError('');
                    setSuccessMessage('');
                  }}
                  className="font-semibold text-slate-400 hover:text-white"
                >
                  Change email
                </button>
              </div>
            </form>
          )}
        </div>
      </Tilt3D>
    </div>
  );
}
