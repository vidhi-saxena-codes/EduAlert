import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Percent,
  Plus,
  RefreshCw,
  UserCheck,
  Users
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { adminApi } from "../../services/adminApi";
import { fetchRoleNotifications } from "../../utils/roleNotifications";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { StatCard } from "../../components/common/StatCard";
import { StatusBadge } from "../../components/common/StatusBadge";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorAlert } from "../../components/admin/ErrorAlert";
import { formatDate, formatRelativeTime } from "../../utils/dateFormat";

function StudentMetricsTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;

  return (
    <div className="rounded-lg border border-[#E5EAF0] bg-white px-3.5 py-2.5 text-xs shadow-lg">
      <div className="mb-1.5 border-b border-[#E5EAF0] pb-1">
        <p className="font-semibold text-[#173B57]">{row?.fullName || row?.name}</p>
        {row?.studentId && (
          <p className="text-[11px] text-[#718096]">
            {row.studentId}
            {row.riskLevel ? ` · ${row.riskLevel} Risk` : ""}
          </p>
        )}
      </div>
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
            <span className="tabular-nums font-semibold text-[#263746]">{entry.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TeacherDashboardPage() {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [referrals, setReferrals] = useState([]);
  const [totalReferrals, setTotalReferrals] = useState(0);
  const [warnings, setWarnings] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [stuRes, refRes, warnRes, notifList] = await Promise.all([
        adminApi.getStudents({ page: 1, limit: 50 }),
        adminApi.getReferrals({ page: 1, limit: 5, sortBy: "createdAt", order: "desc" }),
        adminApi.getEarlyWarnings({ page: 1, limit: 5 }),
        fetchRoleNotifications("Teacher", "")
      ]);

      setStudents(stuRes.data?.students || []);
      setTotalStudents(stuRes.data?.pagination?.total || 0);
      setReferrals(refRes.data?.referrals || []);
      setTotalReferrals(refRes.data?.pagination?.total || 0);
      setWarnings(warnRes.data?.earlyWarnings || []);
      setNotifications(notifList.slice(0, 4));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const highRiskStudents = students.filter(s => s.riskLevel === "High");
  const mediumRiskCount = students.filter(s => s.riskLevel === "Medium").length;
  const lowRiskCount = students.filter(s => s.riskLevel === "Low").length;
  const highRiskCount = highRiskStudents.length;

  const studentsWithAtt = students.filter(
    s => typeof s.attendancePercentage === "number"
  );
  const avgAttendance =
    studentsWithAtt.length > 0
      ? `${Math.round(
          studentsWithAtt.reduce((acc, s) => acc + s.attendancePercentage, 0) /
            studentsWithAtt.length
        )}%`
      : "—";

  const chartData = students.slice(0, 10).map(s => ({
    name: s.name.split(" ")[0],
    fullName: s.name,
    studentId: s.studentId,
    riskLevel: s.riskLevel,
    attendance: s.attendancePercentage ?? 0,
    marks: s.marksPercentage ?? 0
  }));

  const riskDenominator = students.length || 1;

  return (
    <div className="space-y-6">
      {/* Faculty Workspace Header */}
      <section className="rounded-xl border border-[#102B40] border-b-4 border-b-[#287C78] bg-[#173B57] px-6 py-5 text-white shadow-[0_2px_8px_rgba(16,43,64,0.14)]">
        <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#BCE6E3]">
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>EduAlert Faculty Workspace</span>
            </div>

            <h2 className="mt-2 text-xl font-bold tracking-tight text-white sm:text-[22px]">
              Welcome, Faculty Advisor
            </h2>

            <p className="mt-1.5 text-xs text-[#D7E2EC]">
              {loading
                ? "Loading live student monitoring metrics and faculty alerts..."
                : `Monitoring ${totalStudents} enrolled students · ${highRiskCount} high-risk ${
                    highRiskCount === 1 ? "indicator" : "indicators"
                  } · ${totalReferrals} submitted referrals`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="teal"
              size="sm"
              onClick={() => navigate("/teacher/referrals")}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Submit Referral
            </Button>
            <button
              type="button"
              onClick={() => navigate("/teacher/students")}
              className="ea-btn h-8 border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Student Directory
            </button>
            <button
              type="button"
              onClick={() => navigate("/teacher/attendance")}
              className="ea-btn h-8 border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Percent className="h-3.5 w-3.5" aria-hidden="true" />
              Attendance Monitor
            </button>
            <button
              type="button"
              onClick={() => navigate("/teacher/performance")}
              className="ea-btn h-8 border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Academic Marks
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={loadDashboard}
              aria-label="Refresh faculty dashboard"
              className="ea-btn h-8 border border-white/20 bg-[#102B40] px-3 text-xs font-semibold text-[#D7E2EC] hover:bg-white/15 hover:text-white disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {loading ? "Syncing..." : "Refresh"}
            </button>
          </div>
        </div>
      </section>

      <ErrorAlert message={error} onRetry={loadDashboard} />

      {/* 4 KPI Summary Cards */}
      <section aria-label="Faculty Monitoring KPIs" className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Enrolled Students"
          value={error ? "—" : totalStudents}
          meta="University student directory"
          icon={Users}
          tone="navy"
          loading={loading}
          onClick={() => navigate("/teacher/students")}
        />
        <StatCard
          label="High-Risk Students"
          value={error ? "—" : highRiskCount}
          meta={
            error
              ? "Unavailable"
              : `${mediumRiskCount} medium · ${lowRiskCount} low risk`
          }
          icon={AlertTriangle}
          tone="risk"
          loading={loading}
          onClick={() => navigate("/teacher/students")}
        />
        <StatCard
          label="Average Attendance"
          value={error ? "—" : avgAttendance}
          meta={
            studentsWithAtt.length > 0
              ? `Across ${studentsWithAtt.length} sampled records`
              : "No attendance data"
          }
          icon={Percent}
          tone="teal"
          loading={loading}
          onClick={() => navigate("/teacher/attendance")}
        />
        <StatCard
          label="Support Referrals"
          value={error ? "—" : totalReferrals}
          meta="Submitted faculty referrals"
          icon={ClipboardCheck}
          tone="warn"
          loading={loading}
          onClick={() => navigate("/teacher/referrals")}
        />
      </section>

      {/* Performance Chart + Student Monitoring Alerts */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card
          className="min-w-0 lg:col-span-7"
          title="Student Attendance & Academic Marks"
          subtitle="Comparison across sampled students and risk distribution"
          action={
            <Button
              variant="ghost"
              size="sm"
              className="text-[#287C78] hover:bg-[#E9F2F1] hover:text-[#1F6360]"
              onClick={() => navigate("/teacher/performance")}
            >
              Full Overview
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          }
        >
          {loading ? (
            <div className="space-y-3">
              <div className="h-14 animate-pulse rounded-lg bg-[#F5F7FA]" />
              <div className="h-[250px] animate-pulse rounded-lg bg-[#F5F7FA]" />
            </div>
          ) : chartData.length === 0 ? (
            <EmptyState
              title="No student metrics available"
              description="Student attendance and academic marks will appear once students are enrolled."
            />
          ) : (
            <div className="space-y-4">
              {/* Cohort Risk Strip from real students array */}
              <div className="rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#173B57]">
                    Sampled Cohort Risk Breakdown ({students.length} students)
                  </span>
                  <div className="tabular-nums flex flex-wrap items-center gap-3 text-[#718096]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#B42318]" />
                      High: <strong className="text-[#263746]">{highRiskCount}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#D97706]" />
                      Medium: <strong className="text-[#263746]">{mediumRiskCount}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#287C78]" />
                      Low: <strong className="text-[#263746]">{lowRiskCount}</strong>
                    </span>
                  </div>
                </div>
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#E5EAF0]">
                  {highRiskCount > 0 && (
                    <div
                      className="bg-[#B42318]"
                      style={{ width: `${(highRiskCount / riskDenominator) * 100}%` }}
                    />
                  )}
                  {mediumRiskCount > 0 && (
                    <div
                      className="bg-[#D97706]"
                      style={{ width: `${(mediumRiskCount / riskDenominator) * 100}%` }}
                    />
                  )}
                  {lowRiskCount > 0 && (
                    <div
                      className="bg-[#287C78]"
                      style={{ width: `${(lowRiskCount / riskDenominator) * 100}%` }}
                    />
                  )}
                </div>
              </div>

              <div className="h-[245px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                    barCategoryGap="22%"
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5EAF0" />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "#718096" }}
                      dy={6}
                    />
                    <YAxis
                      domain={[0, 100]}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={v => `${v}%`}
                      tick={{ fontSize: 11, fill: "#718096" }}
                    />
                    <Tooltip
                      content={<StudentMetricsTooltip />}
                      cursor={{ fill: "#F5F7FA" }}
                    />
                    <Legend
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: "12px", paddingTop: "10px", color: "#718096" }}
                    />
                    <Bar
                      dataKey="attendance"
                      name="Attendance %"
                      fill="#173B57"
                      maxBarSize={20}
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="marks"
                      name="Marks %"
                      fill="#287C78"
                      maxBarSize={20}
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </Card>

        <Card
          className="min-w-0 lg:col-span-5"
          title="Student Alerts & Monitoring"
          subtitle="Active early warnings and students requiring attention"
          action={
            <Button
              variant="ghost"
              size="sm"
              className="text-[#287C78] hover:bg-[#E9F2F1] hover:text-[#1F6360]"
              onClick={() => navigate("/teacher/students")}
            >
              Students
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          }
        >
          {loading ? (
            <div className="space-y-2.5">
              <div className="h-16 animate-pulse rounded-lg bg-[#F5F7FA]" />
              <div className="h-16 animate-pulse rounded-lg bg-[#F5F7FA]" />
              <div className="h-16 animate-pulse rounded-lg bg-[#F5F7FA]" />
            </div>
          ) : warnings.length === 0 && highRiskStudents.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No active alerts"
              description="No student early warnings or high-risk indicators are currently flagged."
            />
          ) : (
            <div className="space-y-4">
              {warnings.length > 0 && (
                <div className="space-y-2.5">
                  {warnings.map(w => {
                    const accent =
                      w.riskLevel === "High"
                        ? "border-l-[#B42318]"
                        : w.riskLevel === "Medium"
                        ? "border-l-[#B54708]"
                        : "border-l-[#287C78]";
                    return (
                      <article
                        key={w.warningId}
                        className={`rounded-xl border border-[#E5EAF0] border-l-4 ${accent} bg-white p-3 transition-colors hover:border-[#CBD5E1] hover:bg-[#F5F7FA]/45`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <strong className="text-xs font-semibold text-[#173B57]">
                            {w.student?.name || w.studentId} ({w.studentId})
                          </strong>
                          <div className="flex items-center gap-1.5">
                            <StatusBadge value={w.riskLevel} />
                            {w.status && <StatusBadge value={w.status} />}
                          </div>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#263746]">
                          {(w.reasons || []).join(" · ") || "Early warning flagged"}
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#718096]">
                          <span>
                            {w.warningId} · {formatRelativeTime(w.createdAt)}
                          </span>
                          <button
                            type="button"
                            onClick={() => navigate("/teacher/referrals")}
                            className="font-semibold text-[#287C78] hover:text-[#1F6360]"
                          >
                            Refer →
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {highRiskStudents.length > 0 && (
                <div className="border-t border-[#E5EAF0] pt-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#718096]">
                    High-Risk Watchlist
                  </p>
                  <ul className="divide-y divide-[#E5EAF0] rounded-xl border border-[#E5EAF0] bg-[#F5F7FA]/60">
                    {highRiskStudents.slice(0, 3).map(s => (
                      <li
                        key={s.studentId}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#263746]">{s.name}</p>
                          <p className="text-[11px] text-[#718096]">
                            {s.studentId} · {s.departmentId}
                          </p>
                        </div>
                        <div className="tabular-nums shrink-0 text-right text-[11px] text-[#718096]">
                          <span className="font-semibold text-[#B42318]">
                            {s.attendancePercentage ?? "—"}% att
                          </span>
                          {" · "}
                          <span>{s.marksPercentage ?? "—"}% marks</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Card>
      </section>

      {/* Recent Support Referrals + Faculty Notifications */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card
          className="lg:col-span-6"
          title="Recent Support Referrals"
          subtitle="Latest submitted student referrals and department routing status"
          action={
            <Button
              variant="ghost"
              size="sm"
              className="text-[#287C78] hover:bg-[#E9F2F1] hover:text-[#1F6360]"
              onClick={() => navigate("/teacher/referrals")}
            >
              Manage Referrals
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          }
        >
          {loading ? (
            <div className="space-y-2.5">
              <div className="h-16 animate-pulse rounded-lg bg-[#F5F7FA]" />
              <div className="h-16 animate-pulse rounded-lg bg-[#F5F7FA]" />
            </div>
          ) : referrals.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No referrals yet"
              description="Use Submit Referral to escalate student support concerns to a department."
              action={
                <Button
                  variant="teal"
                  size="sm"
                  onClick={() => navigate("/teacher/referrals")}
                >
                  Submit Referral
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-[#E5EAF0] rounded-xl border border-[#E5EAF0] bg-white">
              {referrals.map(r => (
                <li
                  key={r.referralId}
                  className="flex items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-[#F5F7FA]/65"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-[13px] font-semibold text-[#173B57]">
                        {r.student?.name || r.studentName}
                      </p>
                      <span className="rounded-md bg-[#EBF1F6] px-2 py-0.5 text-[10px] font-semibold text-[#173B57]">
                        {r.department?.name || r.departmentId}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[#263746]">{r.reason}</p>
                    <p className="mt-1 text-[11px] text-[#718096]">
                      {r.referralId} · {r.studentId} · {formatDate(r.createdAt)}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <StatusBadge value={r.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          className="lg:col-span-6"
          title="Faculty Notifications"
          subtitle="Recent announcements published for teachers and advisors"
          action={
            <Button
              variant="ghost"
              size="sm"
              className="text-[#287C78] hover:bg-[#E9F2F1] hover:text-[#1F6360]"
              onClick={() => navigate("/teacher/notifications")}
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          }
        >
          {loading ? (
            <div className="space-y-2.5">
              <div className="h-16 animate-pulse rounded-lg bg-[#F5F7FA]" />
              <div className="h-16 animate-pulse rounded-lg bg-[#F5F7FA]" />
            </div>
          ) : notifications.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No notifications yet"
              description="University announcements for faculty will appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {notifications.map(n => (
                <article
                  key={n._id}
                  className="rounded-xl border border-[#E5EAF0] border-l-4 border-l-[#287C78] bg-white px-4 py-3 transition-colors hover:border-[#CBD5E1] hover:bg-[#F5F7FA]/45"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[13px] font-semibold text-[#173B57]">{n.title}</h3>
                    <StatusBadge value={n.targetRole} />
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#263746]">{n.message}</p>
                  {n.createdAt && (
                    <p className="mt-2 text-[11px] text-[#718096]">
                      Posted {formatRelativeTime(n.createdAt)}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
