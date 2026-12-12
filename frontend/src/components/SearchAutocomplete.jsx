import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api';

const buildLocalSuggestions = (events = [], field = 'name', query = '') => {
  const normalized = String(query || '').trim().toLowerCase();
  const seen = new Set();
  const matches = [];

  for (const evt of events) {
    const label = field === 'venue' ? evt?.venue : evt?.name;
    if (!label) continue;
    if (normalized && !label.toLowerCase().includes(normalized)) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    matches.push({
      label,
      category: evt.category,
      venue: evt.venue,
    });
    if (matches.length >= 6) break;
  }

  return matches;
};

export default function SearchAutocomplete({
  name,
  value,
  onChange,
  onSelectSuggestion,
  placeholder,
  ariaLabel,
  icon: Icon,
  field = 'name',
  localEvents = [],
}) {
  const [open, setOpen] = useState(false);
  const [remoteSuggestions, setRemoteSuggestions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);

  const localMatches = useMemo(
    () => buildLocalSuggestions(localEvents, field, value),
    [localEvents, field, value]
  );

  useEffect(() => {
    if (!open) return undefined;

    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/events/suggestions', {
          params: { q: value, field, limit: 8 },
        });
        if (Array.isArray(res?.data?.suggestions)) {
          setRemoteSuggestions(res.data.suggestions);
        }
      } catch {
        // Keep instant local matches on transient network error
      }
    }, 160);

    return () => clearTimeout(timer);
  }, [open, value, field]);

  useEffect(() => {
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const suggestions = useMemo(() => {
    const merged = [...remoteSuggestions, ...localMatches];
    const seen = new Set();
    const list = [];
    const normalized = String(value || '').trim().toLowerCase();

    for (const item of merged) {
      if (!item?.label) continue;
      if (normalized && !item.label.toLowerCase().includes(normalized)) continue;
      const key = item.label.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(item);
      if (list.length >= 8) break;
    }

    return list;
  }, [remoteSuggestions, localMatches, value]);

  const handleSelect = (label) => {
    setOpen(false);
    setActiveIndex(-1);
    onSelectSuggestion(label);
  };

  const handleKeyDown = (event) => {
    if (!open || suggestions.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1
      );
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      handleSelect(suggestions[activeIndex].label);
    } else if (event.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      {Icon && (
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      )}
      <input
        name={name}
        type="text"
        value={value}
        autoComplete="off"
        role="combobox"
        aria-expanded={open && suggestions.length > 0}
        aria-autocomplete="list"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
      />

      {open && suggestions.length > 0 && (
        <ul
          role="listbox"
          aria-label={`${ariaLabel} suggestions`}
          className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
        >
          {suggestions.map((item, idx) => (
            <li key={item.label}>
              <button
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelect(item.label)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition ${
                  idx === activeIndex
                    ? 'bg-indigo-50 text-indigo-900'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="truncate font-semibold text-slate-900">
                  {item.label}
                </span>
                {field === 'name' && item.category && (
                  <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                    {item.category}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
