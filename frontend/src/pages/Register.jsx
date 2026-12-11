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
  Phone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';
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
    whatsappNumber: '',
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
              Join EventSphere in seconds.
            </h2>
            <p className="text-sm text-slate-300">
              Create your customer account, verify via 6-digit Email OTP, and
              book live events with full seat transparency.
            </p>
            <ul className="space-y-2.5 pt-2 text-xs font-medium text-slate-200">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Verified email OTP security at signup
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                One-click ticket cancellation before event start
              </li>
            </ul>
          </div>

          <p className="text-xs text-slate-400">
            Protected by bcrypt & JWT
          </p>
        </div>

        {step === 'register' ? (
          <form onSubmit={handleRegisterSubmit} className="space-y-5 p-8 sm:p-10">
            <div className="space-y-1">
              <h1 className="text-2xl font-extrabold text-slate-900">
                Create Account
              </h1>
              <p className="text-sm text-slate-500">
                Join EventSphere and verify your email via OTP.
              </p>
            </div>

            <AlertBanner variant="error" message={error} />

            <div className="space-y-1.5">
              <label
                htmlFor="name"
                className="block text-sm font-semibold text-slate-700"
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
                  placeholder="Enter Full Name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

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
                  placeholder="Enter Email"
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
                  minLength={8}
                  value={form.password}
                  onChange={handleChange}
                  required
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="whatsappNumber"
                className="block text-sm font-semibold text-slate-700"
              >
                WhatsApp Number{' '}
                <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="whatsappNumber"
                  name="whatsappNumber"
                  type="tel"
                  value={form.whatsappNumber}
                  onChange={handleChange}
                  placeholder="Enter WhatsApp Number"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              <p className="text-[11px] text-slate-400">
                Include country code to receive booked QR tickets on WhatsApp.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Sending OTP...' : 'Register'}
            </button>

            <p className="text-center text-sm text-slate-500">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-bold text-indigo-600 hover:text-indigo-700"
              >
                Login
              </Link>
            </p>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-5 p-8 sm:p-10">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Email Verification
              </span>
              <h1 className="pt-2 text-2xl font-extrabold text-slate-900">
                Verify Your Email
              </h1>
              <p className="text-sm text-slate-500">
                Enter the 6-digit code sent to{' '}
                <strong className="text-slate-900">{pendingEmail}</strong>. Code
                expires in 5 minutes.
              </p>
            </div>

            <AlertBanner variant="success" message={successMessage} />
            <AlertBanner variant="error" message={error} />
            {previewUrl && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                SMTP not configured locally —{' '}
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold underline hover:text-amber-950"
                >
                  Open Ethereal Email Preview
                </a>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="otp"
                className="block text-sm font-semibold text-slate-700"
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center font-mono text-2xl font-bold tracking-[0.4em] text-slate-900 placeholder-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Verify Email'}
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                disabled={loading || cooldown > 0}
                onClick={handleResendOtp}
                className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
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
                className="font-semibold text-slate-500 hover:text-slate-900"
              >
                Change email
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
