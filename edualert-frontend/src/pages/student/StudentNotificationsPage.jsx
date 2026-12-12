import { useState, useEffect, useCallback } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { ArrowRight, Bell, CheckCheck, X } from "lucide-react";
import { adminApi } from "../../services/adminApi";
import { useStudentPortal } from "../../context/StudentContext";
import { useToast } from "../../hooks/useToast";
import { fetchStudentNotifications } from "../../utils/studentNotifications";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { StatusBadge } from "../../components/common/StatusBadge";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorAlert } from "../../components/admin/ErrorAlert";
import { StudentContextBar } from "../../components/student/StudentContextBar";
import { formatDateTime } from "../../utils/dateFormat";

export function StudentNotificationsPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { refreshNotifCount } = useOutletContext() || {};
  const { activeStudentId } = useStudentPortal();

  const [roleFilter, setRoleFilter] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    setActionError(null);
    try {
      const list = await fetchStudentNotifications(roleFilter, activeStudentId);
      setNotifications(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [roleFilter, activeStudentId]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleToggleRead = async item => {
    if (!item?._id) {
      const msg = "Notification identifier is missing.";
      setActionError(msg);
      addToast(msg, "error");
      return;
    }

    setUpdatingId(item._id);
    setActionError(null);
    try {
      const nextState = !item.isRead;
      const res = await adminApi.markNotificationRead(
        item._id,
        nextState,
        activeStudentId
      );
      const updatedNotification = res?.data?.notification;
      setNotifications(prev =>
        prev.map(n =>
          n._id === item._id
            ? {
                ...n,
                isRead:
                  updatedNotification && typeof updatedNotification.isRead === "boolean"
                    ? updatedNotification.isRead
                    : nextState
              }
            : n
        )
      );
      refreshNotifCount?.();
    } catch (err) {
      const msg = err?.message || "Unable to update notification read status.";
      setActionError(msg);
      addToast(msg, "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDismiss = async item => {
    if (!item?._id) return;

    setUpdatingId(item._id);
    setActionError(null);
    try {
      await adminApi.dismissNotification(item._id, activeStudentId);
      setNotifications(prev => prev.filter(n => n._id !== item._id));
      refreshNotifCount?.();
      addToast("Notification dismissed.");
    } catch (err) {
      const msg = err?.message || "Unable to dismiss notification.";
      setActionError(msg);
      addToast(msg, "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    setActionError(null);
    try {
      await adminApi.markAllNotificationsRead({
        studentId: activeStudentId,
        targetRole: roleFilter || undefined
      });
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      refreshNotifCount?.();
      addToast("All student notifications marked as read.");
    } catch (err) {
      const msg = err?.message || "Unable to mark notifications as read.";
      setActionError(msg);
      addToast(msg, "error");
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#173B57]">Notifications</h2>
          <p className="mt-0.5 text-xs text-[#718096]">
            Academic decline alerts, personal support notices, and university announcements.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button variant="secondary" size="sm" onClick={handleMarkAllRead}>
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Mark All Read ({unreadCount})
          </Button>
        )}
      </div>

      <StudentContextBar />

      <ErrorAlert message={error || actionError} onRetry={loadNotifications} />

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <select
            aria-label="Filter announcements"
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value)}
            className="rounded-md border border-[#E5EAF0] bg-white px-3 py-2 text-xs font-medium text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            <option value="">All Relevant (All + Student Alerts)</option>
            <option value="Student">Student Alerts &amp; Notices</option>
            <option value="All">General Announcements (All)</option>
          </select>

          <div className="tabular-nums flex items-center gap-3 text-xs text-[#718096]">
            <span>
              {notifications.length} notification{notifications.length === 1 ? "" : "s"}
            </span>
            {unreadCount > 0 && (
              <span className="rounded bg-[#E9F2F1] px-2 py-0.5 font-semibold text-[#287C78]">
                {unreadCount} unread
              </span>
            )}
          </div>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            <div className="h-20 animate-pulse rounded-md bg-[#F5F7FA]" />
            <div className="h-20 animate-pulse rounded-md bg-[#F5F7FA]" />
          </div>
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            description="Student alerts and university announcements will appear here."
          />
        ) : (
          <div className="space-y-3">
            {notifications.map(n => {
              const borderAccent =
                n.severity === "High"
                  ? "border-l-[#B42318]"
                  : n.severity === "Medium"
                  ? "border-l-[#B54708]"
                  : "border-l-[#287C78]";
              const isBusy = updatingId === n._id;
              return (
                <article
                  key={n._id}
                  className={`rounded-md border border-[#E5EAF0] border-l-[3px] ${borderAccent} ${
                    n.isRead ? "bg-white" : "bg-[#EBF1F6]/35"
                  } px-4 py-3.5 transition-colors`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      {!n.isRead && (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full bg-[#287C78]"
                          title="Unread notification"
                        />
                      )}
                      <h3 className="text-sm font-semibold text-[#173B57]">{n.title}</h3>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                          n.isRead
                            ? "bg-[#F5F7FA] text-[#718096]"
                            : "bg-[#E9F2F1] text-[#287C78]"
                        }`}
                      >
                        {n.isRead ? "Read" : "Unread"}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {n.category && n.category !== "General" && (
                        <span className="hidden rounded border border-[#E5EAF0] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#173B57] sm:inline-block">
                          {n.category}
                        </span>
                      )}
                      {n.severity && <StatusBadge value={n.severity} />}
                      <StatusBadge value={n.targetRole} />
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDismiss(n)}
                        aria-label={`Dismiss notification ${n.title}`}
                        title="Dismiss notification"
                        className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded border border-transparent text-[#718096] hover:border-[#E5EAF0] hover:bg-[#F5F7FA] hover:text-[#173B57] disabled:opacity-40"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-[#263746]">{n.message}</p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EAF0] pt-2.5">
                    <time
                      dateTime={n.createdAt}
                      className="text-[11px] text-[#718096]"
                    >
                      Published {formatDateTime(n.createdAt)}
                    </time>

                    <div className="flex flex-wrap items-center gap-2">
                      {n.actionUrl && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2.5 text-[11px] text-[#287C78] hover:bg-[#E9F2F1] hover:text-[#1F6360]"
                          onClick={() => navigate(n.actionUrl)}
                        >
                          Open Section
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Button>
                      )}
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={isBusy}
                        className="h-7 px-2.5 text-[11px]"
                        onClick={() => handleToggleRead(n)}
                      >
                        {n.isRead ? "Mark Unread" : "Mark as Read"}
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Card>
    </section>
  );
}
