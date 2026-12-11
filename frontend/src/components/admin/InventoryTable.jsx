import { useState } from 'react';
import { formatDateTime } from '../../utils/formatters';

const STATUS_BADGE = {
  available: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  low_stock: 'bg-amber-50 text-amber-800 ring-amber-200',
  sold_out: 'bg-rose-50 text-rose-700 ring-rose-200',
};

const STATUS_LABEL = {
  available: 'Available',
  low_stock: 'Low stock',
  sold_out: 'Sold out',
};

export default function InventoryTable({ items = [], onReplenish, loadingId }) {
  const [quantities, setQuantities] = useState({});

  const handleAdd = async (eventId) => {
    const qty = Number(quantities[eventId]);
    if (!Number.isInteger(qty) || qty < 1) return;
    await onReplenish(eventId, qty);
    setQuantities((prev) => ({ ...prev, [eventId]: '' }));
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
              Event
            </th>
            <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
              Capacity
            </th>
            <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
              Sold
            </th>
            <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
              Available
            </th>
            <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
              Utilization
            </th>
            <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
              Status
            </th>
            <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
              Replenish
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {items.length === 0 ? (
            <tr>
              <td
                colSpan={7}
                className="px-4 py-10 text-center text-sm text-slate-500"
              >
                No inventory items match the selected filter.
              </td>
            </tr>
          ) : (
            items.map((item) => (
              <tr key={item._id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3.5">
                  <div className="font-bold text-slate-900">{item.name}</div>
                  <div className="text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-600">
                      #{item.eventCode}
                    </span>{' '}
                    · {item.category} · {formatDateTime(item.dateTime)}
                  </div>
                </td>
                <td className="px-4 py-3.5 font-semibold tabular-nums text-slate-900">
                  {item.capacity}
                </td>
                <td className="px-4 py-3.5 font-semibold tabular-nums text-indigo-700">
                  {item.soldTickets}
                </td>
                <td className="px-4 py-3.5 font-extrabold tabular-nums text-slate-900">
                  {item.availableSeats}
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          item.status === 'sold_out'
                            ? 'bg-rose-500'
                            : item.status === 'low_stock'
                              ? 'bg-amber-500'
                              : 'bg-indigo-600'
                        }`}
                        style={{ width: `${item.utilizationRate}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-slate-600">
                      {item.utilizationRate}%
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${
                      STATUS_BADGE[item.status] || STATUS_BADGE.available
                    }`}
                  >
                    {STATUS_LABEL[item.status] || 'Available'}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      placeholder="+Seats"
                      aria-label={`Replenish seats for ${item.eventCode}`}
                      value={quantities[item._id] || ''}
                      onChange={(e) =>
                        setQuantities((prev) => ({
                          ...prev,
                          [item._id]: e.target.value,
                        }))
                      }
                      className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-900 outline-none focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      disabled={loadingId === item._id}
                      onClick={() => handleAdd(item._id)}
                      className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white transition hover:bg-indigo-600 disabled:opacity-50"
                    >
                      {loadingId === item._id ? '...' : 'Add'}
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
