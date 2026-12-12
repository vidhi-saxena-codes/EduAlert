import { useState, useEffect, useCallback } from "react";
import { fetchRoleNotifications } from "../../utils/roleNotifications";
import { StatusBadge } from "../../components/common/StatusBadge";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorAlert } from "../../components/admin/ErrorAlert";
import { formatDateTime } from "../../utils/dateFormat";

export function TeacherNotificationsPage() {
  const [roleFilter, setRoleFilter] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchRoleNotifications("Teacher", roleFilter);
      setNotifications(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [roleFilter]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-[#173B57]">Notifications</h2>
        <p className="mt-0.5 text-xs text-[#6C7C8C]">
          Important university announcements and faculty updates.
        </p>
      </div>

      <ErrorAlert message={error} onRetry={loadNotifications} />

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between gap-3">
          <select
            aria-label="Filter faculty announcements"
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            <option value="">All Relevant (All + Teacher)</option>
            <option value="Teacher">Teacher Only</option>
            <option value="All">General (All)</option>
          </select>

          <span className="text-xs text-[#6C7C8C]">
            {notifications.length} announcement{notifications.length === 1 ? "" : "s"}
          </span>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
          </div>
        ) : notifications.length === 0 ? (
          <EmptyState
            title="No notifications yet"
            description="Teacher and university-wide announcements will appear here."
          />
        ) : (
          <div className="space-y-2.5">
            {notifications.map(n => (
              <div
                key={n._id}
                className="rounded-lg border border-slate-200 border-l-4 border-l-[#287C78] bg-white px-4 py-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-[#173B57]">{n.title}</h4>
                  <StatusBadge value={n.targetRole} />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#526375]">{n.message}</p>
                <small className="mt-2 block text-[11px] text-[#6C7C8C]">
                  Published {formatDateTime(n.createdAt)}
                </small>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
