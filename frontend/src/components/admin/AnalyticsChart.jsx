export default function AnalyticsChart({
  title,
  subtitle,
  rightSlot,
  isEmpty = false,
  emptyMessage = 'No data available for the selected range.',
  children,
}) {
  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
        {rightSlot}
      </div>

      {isEmpty ? (
        <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-xs font-medium text-slate-500">
          {emptyMessage}
        </div>
      ) : (
        <div className="h-64 w-full min-w-0">{children}</div>
      )}
    </section>
  );
}
