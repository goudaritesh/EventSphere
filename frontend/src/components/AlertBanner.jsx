export default function AlertBanner({ variant = 'error', message }) {
  if (!message) return null;

  const styles =
    variant === 'success'
      ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
      : 'border-rose-400/30 bg-rose-500/15 text-rose-200';

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`rounded-2xl border px-4 py-3 text-sm backdrop-blur-md ${styles}`}
    >
      {message}
    </div>
  );
}
