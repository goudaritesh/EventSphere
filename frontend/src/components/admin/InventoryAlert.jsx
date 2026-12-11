import { AlertTriangle, XCircle } from 'lucide-react';

export default function InventoryAlert({
  lowStockEvents = [],
  soldOutEvents = [],
}) {
  if (lowStockEvents.length === 0 && soldOutEvents.length === 0) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {soldOutEvents.length > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-rose-800">
            <XCircle className="h-4 w-4 shrink-0" />
            <span>Sold Out Events ({soldOutEvents.length})</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {soldOutEvents.slice(0, 8).map((item) => (
              <span
                key={item._id}
                className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700"
              >
                {item.name} (#{item.eventCode})
              </span>
            ))}
          </div>
        </div>
      )}

      {lowStockEvents.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Low Inventory Alerts ({lowStockEvents.length})</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {lowStockEvents.slice(0, 8).map((item) => (
              <span
                key={item._id}
                className="rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-xs font-semibold text-amber-800"
              >
                {item.name}: {item.availableSeats} left
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
