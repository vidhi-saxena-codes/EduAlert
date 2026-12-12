import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import { adminApi } from "../../services/adminApi";
import { StatusBadge } from "../../components/common/StatusBadge";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorAlert } from "../../components/admin/ErrorAlert";
import { CreateNotificationModal } from "../../components/admin/AdminModals";
import { formatDateTime } from "../../utils/dateFormat";

export function AdminNotificationsPage() {
  const { refreshNotifCount } = useOutletContext() || {};
  const [targetRole, setTargetRole] = useState("");
  const [page, setPage] = useState(1);

  const [notifications, setNotifications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit: 15 };
      if (targetRole) params.targetRole = targetRole;
      const res = await adminApi.getNotifications(params);
      setNotifications(res.data?.notifications || []);
      setPagination(res.data?.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, targetRole]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#173B57]">University Notifications</h2>
          <p className="mt-0.5 text-xs text-[#6C7C8C]">
            Publish announcements and filter notices across university roles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="rounded-lg bg-[#173B57] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#102B40]"
        >
          + Post Notification
        </button>
      </div>

      <ErrorAlert message={error} onRetry={loadNotifications} />

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between gap-3">
          <select
            aria-label="Filter notifications by target role"
            value={targetRole}
            onChange={e => {
              setTargetRole(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            <option value="">All Target Roles</option>
            <option value="All">All</option>
            <option value="Student">Student</option>
            <option value="University Admin">University Admin</option>
            <option value="Department">Department</option>
            <option value="Teacher">Teacher</option>
          </select>

          {pagination && (
            <span className="text-xs text-[#6C7C8C]">
              {pagination.total} announcement{pagination.total === 1 ? "" : "s"}
            </span>
          )}
        </div>

        {loading ? (
          <div className="space-y-2.5">
            <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
          </div>
        ) : notifications.length === 0 ? (
          <EmptyState
            title="No notifications found"
            description="No announcements match this role filter yet."
          />
        ) : (
          <div className="space-y-2.5">
            {notifications.map(n => (
              <div
                key={n._id}
                className="rounded-lg border border-slate-200 border-l-4 border-l-[#287C78] bg-white px-4 py-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-semibold text-[#173B57]">{n.title}</h4>
                    {n.studentId && (
                      <span className="rounded-md bg-[#EBF1F6] px-2 py-0.5 text-[10px] font-semibold text-[#173B57]">
                        {n.studentId}
                      </span>
                    )}
                    {n.category && n.category !== "General" && (
                      <span className="rounded-md bg-[#F5F7FA] px-2 py-0.5 text-[10px] font-semibold text-[#263746]">
                        {n.category}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {n.severity && <StatusBadge value={n.severity} />}
                    <StatusBadge value={n.targetRole} />
                  </div>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#526375]">{n.message}</p>
                <small className="mt-2 block text-[11px] text-[#6C7C8C]">
                  Published {formatDateTime(n.createdAt)}
                </small>
              </div>
            ))}
          </div>
        )}

        {pagination && pagination.total > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 text-xs text-[#6C7C8C]">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!pagination.hasPrevPage}
                onClick={() => setPage(p => p - 1)}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#173B57] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => setPage(p => p + 1)}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#173B57] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <CreateNotificationModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => {
          loadNotifications();
          refreshNotifCount?.();
        }}
      />
    </section>
  );
}
