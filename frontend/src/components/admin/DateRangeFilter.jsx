const PRESETS = [
  { key: 'all', label: 'All Time' },
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7d' },
  { key: '30d', label: 'Last 30d' },
  { key: '90d', label: 'Last 90d' },
  { key: 'year', label: 'This Year' },
  { key: 'custom', label: 'Custom' },
];

export default function DateRangeFilter({
  range,
  startDate,
  endDate,
  onRangeChange,
  onDateChange,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        {PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            onClick={() => onRangeChange(preset.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              range === preset.key
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {range === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
          <label className="text-xs font-semibold text-slate-500">
            From
            <input
              type="date"
              aria-label="Custom start date"
              value={startDate}
              onChange={(e) => onDateChange('startDate', e.target.value)}
              className="ml-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-900"
            />
          </label>
          <label className="text-xs font-semibold text-slate-500">
            To
            <input
              type="date"
              aria-label="Custom end date"
              value={endDate}
              onChange={(e) => onDateChange('endDate', e.target.value)}
              className="ml-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-900"
            />
          </label>
        </div>
      )}
    </div>
  );
}
