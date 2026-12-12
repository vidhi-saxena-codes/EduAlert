import { useState, useEffect, useCallback } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Inbox,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  Users
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { adminApi } from "../../services/adminApi";
import { useToast } from "../../hooks/useToast";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { StatCard } from "../../components/common/StatCard";
import { DataTable } from "../../components/common/DataTable";
import { StatusBadge } from "../../components/common/StatusBadge";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorAlert } from "../../components/admin/ErrorAlert";
import {
  CreateNotificationModal,
  CreateRequestModal,
  CreateStudentModal,
  WarningInterventionsModal
} from "../../components/admin/AdminModals";
import { formatDateTime, formatRelativeTime } from "../../utils/dateFormat";

const STATUS_COLORS = {
  Pending: "#D97706",
  "In Progress": "#173B57",
  Resolved: "#287C78"
};

const ACTIVITY_META = {
  support_request: {
    label: "Support Request",
    Icon: Inbox,
    badgeClass: "bg-[#E9F2F1] text-[#287C78]"
  },
  appointment: {
    label: "Appointment",
    Icon: Calendar,
    badgeClass: "bg-[#FFFAEB] text-[#B54708]"
  },
  early_warning: {
    label: "Early Warning",
    Icon: AlertTriangle,
    badgeClass: "bg-[#FEF3F2] text-[#B42318]"
  },
  teacher_referral: {
    label: "Teacher Referral",
    Icon: ClipboardCheck,
    badgeClass: "bg-[#EBF1F6] text-[#173B57]"
  },
  intervention: {
    label: "Intervention",
    Icon: ShieldCheck,
    badgeClass: "bg-[#ECFDF3] text-[#067647]"
  }
};

function TrendChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const total = payload.reduce((sum, entry) => sum + (Number(entry.value) || 0), 0);

  return (
    <div className="rounded-lg border border-[#E5EAF0] bg-white px-3.5 py-2.5 text-xs shadow-lg">
      <p className="mb-1.5 border-b border-[#E5EAF0] pb-1 font-semibold text-[#173B57]">
        {label}
      </p>
      <div className="space-y-1">
        {payload.map(entry => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-[#718096]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="tabular-nums font-semibold text-[#263746]">{entry.value}</span>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-5 border-t border-[#E5EAF0] pt-1 font-semibold text-[#173B57]">
        <span>Total</span>
        <span className="tabular-nums">{total}</span>
      </div>
    </div>
  );
}

function StatusPieTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const color = STATUS_COLORS[item.name] || "#718096";
  const percentage = item.payload?.percentage;

  return (
    <div className="rounded-lg border border-[#E5EAF0] bg-white px-3 py-2 text-xs shadow-lg">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
        <span className="font-semibold text-[#173B57]">{item.name}</span>
      </div>
      <p className="tabular-nums mt-1 text-[#718096]">
        <strong className="font-semibold text-[#263746]">{item.value}</strong> requests
        {percentage !== undefined ? ` (${percentage}%)` : ""}
      </p>
    </div>
  );
}

function QueueMetricCell({ count, activePillClass }) {
  if (!count) {
    return <span className="tabular-nums text-xs text-[#718096]">0</span>;
  }
  return (
    <span
      className={`tabular-nums inline-flex min-w-[28px] items-center justify-center rounded-md px-2 py-0.5 text-xs font-semibold ${activePillClass}`}
    >
      {count}
    </span>
  );
}

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { apiHealth, refreshNotifCount } = useOutletContext() || {};

  const [trendMonths, setTrendMonths] = useState("6");
  const [deptSort, setDeptSort] = useState("totalRequests:desc");

  const [dashboard, setDashboard] = useState(null);
  const [dashLoading, setDashLoading] = useState(true);
  const [dashError, setDashError] = useState(null);

  const [departments, setDepartments] = useState([]);
  const [deptLoading, setDeptLoading] = useState(true);
  const [deptError, setDeptError] = useState(null);

  const [warnings, setWarnings] = useState([]);
  const [warningsLoading, setWarningsLoading] = useState(true);
  const [warningsError, setWarningsError] = useState(null);

  const [lastSynced, setLastSynced] = useState(null);

  // Quick-action modal state
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const [interventionWarningId, setInterventionWarningId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setDashLoading(true);
    setDashError(null);
    try {
      const params = { activityLimit: 8 };
      if (trendMonths) params.months = trendMonths;
      const res = await adminApi.getDashboard(params);
      setDashboard(res.data);
      setLastSynced(new Date().toISOString());
    } catch (err) {
      setDashError(err.message);
      setDashboard(null);
    } finally {
      setDashLoading(false);
    }
  }, [trendMonths]);

  const loadDepartments = useCallback(async () => {
    setDeptLoading(true);
    setDeptError(null);
    const [sortBy, order] = deptSort.split(":");
    try {
      const res = await adminApi.getDepartments({ sortBy, order });
      setDepartments(res.data?.departments || []);
    } catch (err) {
      setDeptError(err.message);
    } finally {
      setDeptLoading(false);
    }
  }, [deptSort]);

  const loadPriorityWarnings = useCallback(async () => {
    setWarningsLoading(true);
    setWarningsError(null);
    try {
      const res = await adminApi.getEarlyWarnings({ limit: 20 });
      const all = res.data?.earlyWarnings || [];
      const rank = { High: 0, Medium: 1, Low: 2 };
      const prioritized = all
        .filter(w => w.status === "Active" || w.status === "Acknowledged")
        .sort((a, b) => (rank[a.riskLevel] ?? 3) - (rank[b.riskLevel] ?? 3))
        .slice(0, 5);
      setWarnings(prioritized);
    } catch (err) {
      setWarningsError(err.message);
    } finally {
      setWarningsLoading(false);
    }
  }, []);

  const refreshAll = useCallback(() => {
    apiHealth?.refresh?.();
    loadDashboard();
    loadDepartments();
    loadPriorityWarnings();
  }, [apiHealth, loadDashboard, loadDepartments, loadPriorityWarnings]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  useEffect(() => {
    loadPriorityWarnings();
  }, [loadPriorityWarnings]);

  const handleAcknowledge = async warningId => {
    try {
      await adminApi.updateEarlyWarning(warningId, { status: "Acknowledged" });
      addToast(`Warning ${warningId} acknowledged.`);
      loadPriorityWarnings();
      loadDashboard();
    } catch (err) {
      addToast(err.message, "error");
    }
  };

  const trends = dashboard?.monthlyRequestTrends || [];
  const distribution = dashboard?.requestStatusDistribution || [];
  const recentActivity = dashboard?.recentActivity || [];

  const deptColumns = [
    {
      key: "name",
      label: "Department",
      render: dept => (
        <div>
          <div className="font-semibold text-[#173B57]">{dept.name}</div>
          <span className="mt-0.5 inline-block text-[11px] font-medium text-[#718096]">
            {dept.departmentId}
          </span>
        </div>
      )
    },
    {
      key: "totalRequests",
      label: "Total",
      render: dept => (
        <span className="tabular-nums font-bold text-[#173B57]">{dept.totalRequests}</span>
      )
    },
    {
      key: "pendingRequests",
      label: "Pending",
      render: dept => (
        <QueueMetricCell
          count={dept.pendingRequests}
          activePillClass="bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89]"
        />
      )
    },
    {
      key: "inProgressRequests",
      label: "In Progress",
      render: dept => (
        <QueueMetricCell
          count={dept.inProgressRequests}
          activePillClass="bg-[#EBF1F6] text-[#173B57] border border-[#D0DCE8]"
        />
      )
    },
    {
      key: "resolvedRequests",
      label: "Resolved",
      render: dept => (
        <QueueMetricCell
          count={dept.resolvedRequests}
          activePillClass="bg-[#E9F2F1] text-[#287C78] border border-[#CBE4E2]"
        />
      )
    },
    {
      key: "resolutionRate",
      label: "Resolution Rate",
      render: dept => {
        const rate =
          dept.totalRequests > 0
            ? Math.round((dept.resolvedRequests / dept.totalRequests) * 100)
            : 0;
        return (
          <div className="flex items-center gap-2.5">
            <div className="h-2 w-24 overflow-hidden rounded-full bg-[#E5EAF0]">
              <div
                className="h-full rounded-full bg-[#287C78] transition-all duration-300"
                style={{ width: `${rate}%` }}
              />
            </div>
            <span className="tabular-nums w-9 text-xs font-semibold text-[#263746]">
              {rate}%
            </span>
          </div>
        );
      }
    },
    {
      key: "actions",
      label: "",
      render: dept => (
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              navigate(`/admin/requests?departmentId=${encodeURIComponent(dept.departmentId)}`)
            }
          >
            View Queue
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Executive Command Bar */}
      <section className="ea-card flex flex-col justify-between gap-4 px-5 py-4 xl:flex-row xl:items-center">
        <div className="min-w-0">
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#287C78]">
            University Operations
          </span>
          <h2 className="mt-0.5 text-[17px] font-semibold tracking-tight text-[#173B57]">
            Admin Command Center
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-[#718096]">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {lastSynced
                ? `Last synced ${formatDateTime(lastSynced)}`
                : "Live telemetry from university student support services"}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Quick Actions">
          <Button variant="primary" size="sm" onClick={() => setStudentModalOpen(true)}>
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Student
          </Button>
          <Button variant="teal" size="sm" onClick={() => setRequestModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Request
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate("/admin/early-warnings")}
          >
            <AlertTriangle className="h-3.5 w-3.5 text-[#B54708]" aria-hidden="true" />
            Review Warnings
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setNotifModalOpen(true)}>
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            Post Notice
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={dashLoading}
            onClick={refreshAll}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${dashLoading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            {dashLoading ? "Syncing..." : "Refresh"}
          </Button>
        </div>
      </section>

      <ErrorAlert message={dashError} onRetry={refreshAll} />

      {/* KPI Metrics */}
      <section aria-label="Key Performance Indicators" className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Students"
          value={dashError ? "—" : (dashboard?.totalStudents ?? 0)}
          meta="Enrolled student records"
          icon={Users}
          tone="navy"
          loading={dashLoading}
          onClick={() => navigate("/admin/students")}
        />
        <StatCard
          label="Support Requests"
          value={dashError ? "—" : (dashboard?.totalRequests ?? 0)}
          meta={
            dashError
              ? "Unavailable"
              : `${dashboard?.pendingRequests ?? 0} pending · ${dashboard?.inProgressRequests ?? 0} in progress`
          }
          icon={Inbox}
          tone="teal"
          loading={dashLoading}
          onClick={() => navigate("/admin/requests")}
        />
        <StatCard
          label="Pending Appointments"
          value={dashError ? "—" : (dashboard?.pendingAppointments ?? 0)}
          meta="Awaiting counselling schedule"
          icon={Calendar}
          tone="warn"
          loading={dashLoading}
          onClick={() => navigate("/admin/appointments")}
        />
        <StatCard
          label="Active Early Warnings"
          value={dashError ? "—" : (dashboard?.earlyWarningsCount ?? 0)}
          meta="Active & acknowledged alerts"
          icon={AlertTriangle}
          tone="risk"
          loading={dashLoading}
          onClick={() => navigate("/admin/early-warnings")}
        />
      </section>

      {/* Analytics & Queue Distribution */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card
          className="min-w-0 lg:col-span-7"
          title="Monthly Request Trends"
          subtitle="Volume and resolution trajectory by creation month"
          action={
            <select
              aria-label="Select trend timeframe"
              value={trendMonths}
              onChange={e => setTrendMonths(e.target.value)}
              className="rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#263746] hover:border-[#CBD5E1] focus:border-[#287C78] focus:outline-none"
            >
              <option value="">All Time</option>
              <option value="3">Last 3 Months</option>
              <option value="6">Last 6 Months</option>
              <option value="12">Last 12 Months</option>
            </select>
          }
        >
          {dashLoading ? (
            <div className="h-[280px] animate-pulse rounded-lg bg-[#F5F7FA]" />
          ) : trends.length === 0 ? (
            <EmptyState
              title="No trend data available"
              description="No support requests have been recorded for the selected period."
            />
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={trends}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  barCategoryGap="24%"
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5EAF0" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#718096" }}
                    dy={6}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#718096" }}
                  />
                  <Tooltip
                    content={<TrendChartTooltip />}
                    cursor={{ fill: "#F5F7FA" }}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: "12px", paddingTop: "12px", color: "#718096" }}
                  />
                  <Bar
                    dataKey="pending"
                    name="Pending"
                    stackId="a"
                    fill="#D97706"
                    maxBarSize={38}
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="inProgress"
                    name="In Progress"
                    stackId="a"
                    fill="#173B57"
                    maxBarSize={38}
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="resolved"
                    name="Resolved"
                    stackId="a"
                    fill="#287C78"
                    maxBarSize={38}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card
          className="min-w-0 lg:col-span-5"
          title="Request Status Distribution"
          subtitle="Current queue breakdown across all departments"
        >
          {dashLoading ? (
            <div className="h-[280px] animate-pulse rounded-lg bg-[#F5F7FA]" />
          ) : (dashboard?.totalRequests || 0) === 0 ? (
            <EmptyState
              title="No support requests yet"
              description="Status distribution will appear once requests are logged."
            />
          ) : (
            <div className="flex flex-col justify-between">
              <div className="relative h-[196px] w-full">
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="tabular-nums text-2xl font-bold tracking-tight text-[#173B57]">
                    {dashboard?.totalRequests ?? 0}
                  </span>
                  <span className="text-[11px] font-medium text-[#718096]">Total</span>
                </div>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distribution}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={82}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {distribution.map(entry => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_COLORS[entry.status] || "#718096"}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<StatusPieTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[#E5EAF0] pt-4 sm:grid-cols-3">
                {distribution.map(item => (
                  <div
                    key={item.status}
                    className="rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 py-2"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: STATUS_COLORS[item.status] || "#718096" }}
                      />
                      <span className="truncate text-[11px] font-medium text-[#718096]">
                        {item.status}
                      </span>
                    </div>
                    <div className="tabular-nums mt-1 flex items-baseline justify-between gap-1">
                      <strong className="text-sm font-bold text-[#173B57]">
                        {item.count}
                      </strong>
                      <span className="text-[11px] font-medium text-[#718096]">
                        {item.percentage}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </section>

      {/* Early Warnings & Activity Feed */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card
          className="lg:col-span-6"
          title="Prioritized Early Warnings"
          subtitle="Active and acknowledged student risk alerts requiring review"
          action={
            <Button
              variant="ghost"
              size="sm"
              className="text-[#287C78] hover:bg-[#E9F2F1] hover:text-[#1F6360]"
              onClick={() => navigate("/admin/early-warnings")}
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          }
        >
          {warningsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }, (_, idx) => (
                <div
                  key={idx}
                  className="h-20 animate-pulse rounded-lg border border-[#E5EAF0] bg-[#F5F7FA]"
                />
              ))}
            </div>
          ) : warningsError ? (
            <EmptyState
              icon={AlertTriangle}
              title="Unable to load early warnings"
              description={warningsError}
              action={
                <Button variant="secondary" size="sm" onClick={loadPriorityWarnings}>
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry
                </Button>
              }
            />
          ) : warnings.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="All clear"
              description="No active or acknowledged early warnings require immediate review."
            />
          ) : (
            <div className="space-y-3">
              {warnings.map(w => {
                const borderAccent =
                  w.riskLevel === "High"
                    ? "border-l-[#B42318]"
                    : w.riskLevel === "Medium"
                    ? "border-l-[#B54708]"
                    : "border-l-[#067647]";
                const studentLabel = w.student?.name
                  ? `${w.student.name} (${w.studentId})`
                  : w.studentId;
                return (
                  <article
                    key={w.warningId}
                    className={`rounded-xl border border-[#E5EAF0] border-l-4 ${borderAccent} bg-white p-3.5 transition-colors hover:border-[#CBD5E1] hover:bg-[#F5F7FA]/45`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="text-[13px] font-semibold text-[#173B57]">
                        {studentLabel}
                      </h3>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge value={w.riskLevel} />
                        <StatusBadge value={w.status} />
                      </div>
                    </div>

                    <p className="mt-1.5 text-xs leading-relaxed text-[#263746]">
                      {(w.reasons || []).join(" · ") || "Early warning flagged"}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EAF0] pt-2.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#718096]">
                        <span className="font-medium text-[#263746]">{w.warningId}</span>
                        <span>·</span>
                        <span>{w.department?.name || w.departmentId}</span>
                        <span>·</span>
                        <span>{formatRelativeTime(w.createdAt)}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {w.status === "Active" && (
                          <Button
                            variant="secondary"
                            size="sm"
                            className="h-7 px-2.5 text-[11px]"
                            onClick={() => handleAcknowledge(w.warningId)}
                          >
                            Acknowledge
                          </Button>
                        )}
                        <Button
                          variant="teal"
                          size="sm"
                          className="h-7 px-2.5 text-[11px]"
                          onClick={() => setInterventionWarningId(w.warningId)}
                        >
                          Intervene
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </Card>

        <Card
          className="lg:col-span-6"
          title="Recent University Activity"
          subtitle="Latest requests, appointments, referrals, and interventions"
        >
          {dashLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }, (_, idx) => (
                <div
                  key={idx}
                  className="h-14 animate-pulse rounded-lg border border-[#E5EAF0] bg-[#F5F7FA]"
                />
              ))}
            </div>
          ) : recentActivity.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No recent activity"
              description="Activity across requests, appointments, warnings, and interventions will appear here."
            />
          ) : (
            <ul className="divide-y divide-[#E5EAF0] rounded-xl border border-[#E5EAF0] bg-white">
              {recentActivity.map(item => {
                const meta = ACTIVITY_META[item.type] || {
                  label: "Activity",
                  Icon: Activity,
                  badgeClass: "bg-[#F5F7FA] text-[#718096]"
                };
                const TypeIcon = meta.Icon;
                return (
                  <li
                    key={`${item.type}-${item.id}`}
                    className="flex items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-[#F5F7FA]/65"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.badgeClass}`}
                        aria-hidden="true"
                      >
                        <TypeIcon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-[#263746]">
                          {item.title || "Support Activity"}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#718096]">
                          <span className="font-medium text-[#263746]">{meta.label}</span>
                          {" · "}
                          {item.studentName || item.studentId || "University Record"}
                          {item.departmentId ? ` · ${item.departmentId}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <StatusBadge value={item.status || "Recorded"} />
                      <time
                        dateTime={item.createdAt}
                        title={formatDateTime(item.createdAt)}
                        className="tabular-nums whitespace-nowrap text-[11px] text-[#718096]"
                      >
                        {formatRelativeTime(item.createdAt)}
                      </time>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </section>

      {/* Department-Wise Request Overview */}
      <Card
        title="Department-Wise Request Overview"
        subtitle="Workload and resolution coverage across all 12 university support units"
        action={
          <select
            aria-label="Sort departments"
            value={deptSort}
            onChange={e => setDeptSort(e.target.value)}
            className="rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#263746] hover:border-[#CBD5E1] focus:border-[#287C78] focus:outline-none"
          >
            <option value="totalRequests:desc">Highest Volume</option>
            <option value="pendingRequests:desc">Most Pending</option>
            <option value="name:asc">Department Name (A–Z)</option>
          </select>
        }
      >
        <ErrorAlert message={deptError} onRetry={loadDepartments} />

        <DataTable
          columns={deptColumns}
          rows={departments}
          loading={deptLoading}
          emptyMessage="No departments seeded in the database."
          rowKey={dept => dept.departmentId}
        />
      </Card>

      {/* Quick-Action Modals */}
      <CreateStudentModal
        open={studentModalOpen}
        onClose={() => setStudentModalOpen(false)}
        departments={departments}
        onSuccess={refreshAll}
      />
      <CreateRequestModal
        open={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        departments={departments}
        onSuccess={refreshAll}
      />
      <CreateNotificationModal
        open={notifModalOpen}
        onClose={() => setNotifModalOpen(false)}
        onSuccess={() => {
          loadDashboard();
          refreshNotifCount?.();
        }}
      />
      <WarningInterventionsModal
        warningId={interventionWarningId}
        onClose={() => setInterventionWarningId(null)}
        onSuccess={refreshAll}
      />
    </div>
  );
}
