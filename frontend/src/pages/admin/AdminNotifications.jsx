import { useCallback, useEffect, useState } from 'react';
import { BellRing, AlertTriangle, XCircle, Clock, CheckCheck } from 'lucide-react';
import { adminService } from '../../services/adminService';
import AlertBanner from '../../components/AlertBanner';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatDateTime } from '../../utils/formatters';

const ALERT_BADGE = {
  SOLD_OUT: { icon: XCircle, cls: 'border-rose-200 bg-rose-50 text-rose-800' },
  LOW_STOCK: { icon: AlertTriangle, cls: 'border-amber-200 bg-amber-50 text-amber-800' },
  EVENT_SOON: { icon: Clock, cls: 'border-sky-200 bg-sky-50 text-sky-800' },
};

export default function AdminNotifications() {
  const [data, setData] = useState({
    unreadCount: 0,
    operationalAlerts: [],
    activityNotifications: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getNotifications();
      setData(res);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load admin alerts.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async () => {
    try {
      await adminService.markNotificationsRead();
      setData((prev) => ({
        ...prev,
        unreadCount: 0,
        activityNotifications: prev.activityNotifications.map((item) => ({
          ...item,
          isRead: true,
        })),
      }));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to update read status.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-slate-900 bg-craft-grid px-6 py-7 text-white shadow-lg sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center rounded-md bg-indigo-500/20 px-2.5 py-1 text-xs font-bold text-indigo-200 ring-1 ring-inset ring-indigo-400/30">
              Operational Alerts
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
              Alerts &amp; Notifications
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Live low-stock, sold-out, upcoming-start (72h), and booking/cancellation events.
            </p>
          </div>
          {data.unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkRead}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-sm hover:bg-indigo-50"
            >
              <CheckCheck className="h-4 w-4" />
              <span>Mark Admin Alerts Read ({data.unreadCount})</span>
            </button>
          )}
        </div>
      </div>

      <AlertBanner variant="error" message={error} />

      {loading ? (
        <div className="p-10 text-center text-sm text-slate-500">
          Loading operational alerts...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-base font-extrabold text-slate-900">
              Live Inventory &amp; Schedule Alerts ({data.operationalAlerts.length})
            </h2>
            {data.operationalAlerts.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                All events have healthy inventory and schedule buffers.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {data.operationalAlerts.map((alert) => {
                  const cfg = ALERT_BADGE[alert.type] || ALERT_BADGE.EVENT_SOON;
                  const Icon = cfg.icon;
                  return (
                    <li
                      key={alert.id}
                      className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs ${cfg.cls}`}
                    >
                      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <p className="font-bold">{alert.title}</p>
                        <p className="mt-0.5 opacity-90">{alert.message}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-base font-extrabold text-slate-900">
              Recent Booking &amp; System Activity ({data.activityNotifications.length})
            </h2>
            {data.activityNotifications.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No booking or system notification logs yet.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {data.activityNotifications.map((item) => (
                  <li
                    key={item._id}
                    className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs"
                  >
                    <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-900">{item.title}</p>
                      <p className="mt-0.5 text-slate-600">{item.message}</p>
                      {item.createdAt && (
                        <p className="mt-1 text-[10px] text-slate-400">
                          {formatDateTime(item.createdAt)}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
