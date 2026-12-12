import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Calendar,
  ChevronDown,
  FileText,
  Percent,
  Plus,
  ShieldCheck,
  TrendingDown
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { useStudentPortal } from "../../context/StudentContext";
import { StatusBadge } from "../../components/common/StatusBadge";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorAlert } from "../../components/admin/ErrorAlert";
import { formatCounsellorName } from "../../utils/counsellorDisplay";
import { formatDate, formatDateTime, formatRelativeTime } from "../../utils/dateFormat";

const POSITIVE_LINE_COLOR = "#15803D";
const DECLINING_LINE_COLOR = "#B42318";

function getDynamicGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getPriorAverage(values) {
  if (!Array.isArray(values) || values.length < 2) return null;
  const prior = values.slice(0, -1);
  const sum = prior.reduce((acc, v) => acc + v, 0);
  return Math.round(sum / prior.length);
}

function AnalyticsTooltip({ active, payload, label, seriesLabel }) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];

  return (
    <div className="rounded-2xl border border-[#E5EAF0] bg-white px-3.5 py-2.5 text-xs shadow-[0_8px_24px_rgba(16,43,64,0.12)]">
      <p className="font-semibold text-[#173B57]">{label}</p>
      <p className="tabular-nums mt-0.5 text-[#526375]">
        {seriesLabel}:{" "}
        <strong className="font-semibold text-[#173B57]">{entry.value}%</strong>
      </p>
      {entry.payload?.sgpa !== undefined && entry.payload?.sgpa !== null && (
        <p className="tabular-nums text-[#526375]">
          Term SGPA:{" "}
          <strong className="font-semibold text-[#287C78]">
            {entry.payload.sgpa.toFixed(2)}
          </strong>
        </p>
      )}
    </div>
  );
}

export function StudentDashboardPage() {
  const navigate = useNavigate();
  const {
    activeStudentId,
    setActiveStudentId,
    studentOptions,
    profile,
    loading,
    error,
    reload
  } = useStudentPortal();

  const greeting = getDynamicGreeting();
  const student = profile?.student;
  const department = profile?.department;
  const academic = profile?.academicDetails;
  const supportRequests = profile?.supportRequests || [];
  const appointments = profile?.appointments || [];
  const earlyWarnings = profile?.earlyWarnings || [];
  const declineAlerts = profile?.declineAlerts || [];
  const interventions = profile?.interventions || [];

  const openRequests = supportRequests.filter(r => r.status !== "Resolved");
  const resolvedRequestsCount = supportRequests.length - openRequests.length;
  const pendingAppointments = appointments.filter(a => a.status === "Pending");
  const activeWarnings = earlyWarnings.filter(
    w => w.status === "Active" || w.status === "Acknowledged"
  );

  const attendanceHistory = academic?.attendanceHistory || [];
  const academicHistory = academic?.academicHistory || [];

  const attendanceDeclining = declineAlerts.some(a => a.category === "Attendance");
  const academicsDeclining = declineAlerts.some(a => a.category === "Academics");

  const attendanceBaseline = getPriorAverage(
    attendanceHistory.map(h => h?.percentage).filter(v => typeof v === "number")
  );
  const academicBaseline = getPriorAverage(
    academicHistory.map(h => h?.marksPercentage).filter(v => typeof v === "number")
  );

  const riskPillClass =
    student?.riskLevel === "High"
      ? "bg-[#FEF3F2] text-[#B42318]"
      : student?.riskLevel === "Medium"
      ? "bg-[#FFFAEB] text-[#B54708]"
      : "bg-[#E9F2F1] text-[#287C78]";

  return (
    <div className="space-y-6 pb-2">
      {/* Wide Rounded Navy-to-Teal Gradient Hero */}
      <section className="rounded-[24px] bg-gradient-to-r from-[#102B40] via-[#173B57] to-[#287C78] px-6 py-6 text-white shadow-[0_14px_34px_rgba(23,59,87,0.2)] sm:px-8 sm:py-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="min-w-0">
            {loading && !student ? (
              <div className="space-y-2.5">
                <div className="h-4 w-32 animate-pulse rounded-full bg-white/15" />
                <div className="h-8 w-64 animate-pulse rounded-xl bg-white/20" />
                <div className="h-4 w-80 animate-pulse rounded-full bg-white/10" />
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold tracking-wide text-[#E9F2F1]">
                    Student Portal
                  </span>
                  {student?.riskLevel && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${riskPillClass}`}
                    >
                      {student.riskLevel} Risk Standing
                    </span>
                  )}
                </div>

                <h2
                  className="mt-2.5 text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-[28px]"
                  style={{ color: "#FFFFFF" }}
                >
                  {student ? `${greeting}, ${student.name}` : `${greeting}`}
                </h2>

                {student && (
                  <>
                    <div className="tabular-nums mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#E9F2F1]">
                      <span className="rounded-full bg-[#102B40]/60 px-3 py-1 font-semibold text-white">
                        {student.studentId}
                      </span>
                      <span className="rounded-full bg-white/12 px-3 py-1 font-medium text-white">
                        {student.course} · Semester {student.semester}
                      </span>
                      {department?.name && (
                        <span className="rounded-full bg-white/12 px-3 py-1 text-[#E9F2F1]">
                          {department.name}
                        </span>
                      )}
                      {typeof academic?.cgpa === "number" && (
                        <span className="rounded-full bg-[#E9F2F1] px-3 py-1 font-bold text-[#173B57]">
                          CGPA {academic.cgpa.toFixed(2)}
                        </span>
                      )}
                    </div>

                    <p className="mt-2.5 text-xs text-[#D7E8E6]">
                      {declineAlerts.length > 0
                        ? `You have ${declineAlerts.length} active performance ${
                            declineAlerts.length === 1 ? "alert" : "alerts"
                          } below. Academic advising and counselling support are available anytime.`
                        : "Your attendance and academic indicators are currently on track."}
                    </p>
                  </>
                )}
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {studentOptions.length > 0 && (
              <div className="relative">
                <select
                  aria-label="Switch active student"
                  value={activeStudentId}
                  onChange={e => setActiveStudentId(e.target.value)}
                  className="h-10 appearance-none rounded-2xl border border-white/25 bg-[#102B40]/75 py-2 pr-8 pl-3.5 text-xs font-semibold text-white hover:border-white/45 focus:border-[#E9F2F1] focus:outline-none"
                >
                  {studentOptions.map(s => (
                    <option
                      key={s.studentId}
                      value={s.studentId}
                      className="bg-white text-[#263746]"
                    >
                      {s.name} ({s.studentId})
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#E9F2F1]"
                  aria-hidden="true"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate("/student/report")}
              className="inline-flex h-10 items-center gap-1.5 rounded-2xl bg-white px-4 text-xs font-semibold text-[#173B57] shadow-sm transition-all hover:bg-[#E9F2F1]"
            >
              <Plus className="h-3.5 w-3.5 text-[#287C78]" aria-hidden="true" />
              Report a Problem
            </button>

            <button
              type="button"
              onClick={() => navigate("/student/appointments")}
              className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-white/25 bg-white/12 px-4 text-xs font-semibold text-white transition-all hover:bg-white/22"
            >
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              Book Counselling
            </button>
          </div>
        </div>
      </section>

      <ErrorAlert message={error} onRetry={reload} />

      {/* Floating Performance & Attendance Decline Alerts (hidden when none detected) */}
      {!loading && declineAlerts.length > 0 && (
        <section
          aria-label="Performance and Attendance Decline Alerts"
          className="space-y-3"
        >
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-[#B42318]" aria-hidden="true" />
              <h3 className="text-sm font-bold text-[#173B57]">
                Performance &amp; Attendance Alerts
              </h3>
            </div>
            <span className="text-xs font-medium text-[#718096]">
              {declineAlerts.length} active {declineAlerts.length === 1 ? "alert" : "alerts"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {declineAlerts.map(alert => {
              const isHigh = alert.severity === "High";
              return (
                <article
                  key={alert.warningId}
                  role="alert"
                  className={`flex flex-col justify-between gap-4 rounded-[20px] p-5 shadow-[0_8px_24px_rgba(16,43,64,0.06)] ${
                    isHigh
                      ? "border border-[#FECDCA] bg-gradient-to-br from-[#FEF3F2] to-white"
                      : "border border-[#FEDF89] bg-gradient-to-br from-[#FFFAEB] to-white"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-2xl ${
                            isHigh
                              ? "bg-[#FEE4E2] text-[#B42318]"
                              : "bg-[#FEF0C7] text-[#B54708]"
                          }`}
                          aria-hidden="true"
                        >
                          <AlertTriangle className="h-4 w-4" />
                        </span>
                        <div>
                          <h4 className="text-sm font-bold text-[#173B57]">{alert.title}</h4>
                          <span className="text-[11px] font-medium text-[#718096]">
                            {alert.category} Alert
                          </span>
                        </div>
                      </div>
                      <StatusBadge value={alert.severity} />
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-[#263746]">
                      {alert.message}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {alert.baselineAverage !== null && alert.currentValue !== null ? (
                      <div className="tabular-nums flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2 text-xs shadow-xs">
                        <span className="text-[#718096]">
                          Usual{" "}
                          <strong className="font-bold text-[#173B57]">
                            {alert.baselineAverage}%
                          </strong>
                        </span>
                        <span className="text-[#CBD5E1]" aria-hidden="true">→</span>
                        <span className="text-[#718096]">
                          Current{" "}
                          <strong
                            className={`font-bold ${
                              isHigh ? "text-[#B42318]" : "text-[#B54708]"
                            }`}
                          >
                            {alert.currentValue}%
                          </strong>
                        </span>
                      </div>
                    ) : (
                      <span />
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(alert.actionUrl || "/student/academics")}
                        className="rounded-xl border border-[#E5EAF0] bg-white px-3 py-1.5 text-xs font-semibold text-[#173B57] hover:bg-[#F5F7FA]"
                      >
                        View Academics
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate("/student/report")}
                        className="rounded-xl bg-[#287C78] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1F6360]"
                      >
                        Get Support
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 4 Floating Soft KPI Cards */}
      <section
        aria-label="Key Student Metrics"
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
      >
        <button
          type="button"
          onClick={() => navigate("/student/academics")}
          className="group rounded-[20px] bg-white p-5 text-left shadow-[0_6px_26px_rgba(16,43,64,0.05)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(16,43,64,0.08)]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#718096]">Attendance</span>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EBF1F6] text-[#173B57]">
              <Percent className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {loading ? (
            <div className="mt-3 h-8 w-20 animate-pulse rounded-xl bg-[#F5F7FA]" />
          ) : (
            <p className="tabular-nums mt-3 text-[28px] font-bold leading-none tracking-tight text-[#173B57]">
              {error ||
              student?.attendancePercentage === null ||
              student?.attendancePercentage === undefined
                ? "—"
                : `${student.attendancePercentage}%`}
            </p>
          )}
          <p className="mt-2.5 text-xs text-[#718096]">
            {student ? `Target 75% · Semester ${student.semester}` : "Current attendance"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate("/student/academics")}
          className="group rounded-[20px] bg-gradient-to-br from-white to-[#E9F2F1]/50 p-5 text-left shadow-[0_6px_26px_rgba(16,43,64,0.05)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(16,43,64,0.08)]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#718096]">Average Marks</span>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#E9F2F1] text-[#287C78]">
              <Award className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {loading ? (
            <div className="mt-3 h-8 w-20 animate-pulse rounded-xl bg-[#F5F7FA]" />
          ) : (
            <p className="tabular-nums mt-3 text-[28px] font-bold leading-none tracking-tight text-[#173B57]">
              {error ||
              student?.marksPercentage === null ||
              student?.marksPercentage === undefined
                ? "—"
                : `${student.marksPercentage}%`}
            </p>
          )}
          <p className="tabular-nums mt-2.5 text-xs font-semibold text-[#287C78]">
            {typeof academic?.cgpa === "number"
              ? `CGPA ${academic.cgpa.toFixed(2)} / 10.0`
              : "Aggregate score"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate("/student/requests")}
          className="group rounded-[20px] bg-white p-5 text-left shadow-[0_6px_26px_rgba(16,43,64,0.05)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(16,43,64,0.08)]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#718096]">Support Requests</span>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFFAEB] text-[#B54708]">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {loading ? (
            <div className="mt-3 h-8 w-14 animate-pulse rounded-xl bg-[#F5F7FA]" />
          ) : (
            <p className="tabular-nums mt-3 text-[28px] font-bold leading-none tracking-tight text-[#173B57]">
              {error ? "—" : supportRequests.length}
            </p>
          )}
          <p className="tabular-nums mt-2.5 text-xs text-[#718096]">
            {error
              ? "Unavailable"
              : `${openRequests.length} open · ${resolvedRequestsCount} resolved`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate("/student/appointments")}
          className="group rounded-[20px] bg-white p-5 text-left shadow-[0_6px_26px_rgba(16,43,64,0.05)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(16,43,64,0.08)]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#718096]">
              Counselling Appointments
            </span>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EBF1F6] text-[#173B57]">
              <Calendar className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {loading ? (
            <div className="mt-3 h-8 w-14 animate-pulse rounded-xl bg-[#F5F7FA]" />
          ) : (
            <p className="tabular-nums mt-3 text-[28px] font-bold leading-none tracking-tight text-[#173B57]">
              {error ? "—" : appointments.length}
            </p>
          )}
          <p className="tabular-nums mt-2.5 text-xs text-[#718096]">
            {error ? "Unavailable" : `${pendingAppointments.length} pending review`}
          </p>
        </button>
      </section>

      {/* Two Floating Analytical Line Charts */}
      <section aria-label="Academic Analytics" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Attendance Trend Card */}
        <div className="min-w-0 rounded-[22px] bg-white p-6 shadow-[0_8px_28px_rgba(16,43,64,0.05)]">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-block rounded-full bg-[#EBF1F6] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#173B57]">
                Attendance
              </span>
              <h3 className="mt-1.5 text-base font-bold text-[#173B57]">
                Attendance Trend
              </h3>
              <p className="text-xs text-[#718096]">Monthly recorded attendance percentage</p>
            </div>
            <div className="text-right">
              <div className="flex items-center justify-end gap-2">
                <span className="tabular-nums text-lg font-bold text-[#173B57]">
                  {academic?.attendancePercentage !== null &&
                  academic?.attendancePercentage !== undefined
                    ? `${academic.attendancePercentage}%`
                    : "—"}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    attendanceDeclining
                      ? "bg-[#FEF3F2] text-[#B42318]"
                      : "bg-[#E9F2F1] text-[#15803D]"
                  }`}
                >
                  {attendanceDeclining ? "Declining" : "Stable"}
                </span>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="h-[220px] animate-pulse rounded-2xl bg-[#F5F7FA]" />
          ) : attendanceHistory.length === 0 ? (
            <EmptyState
              title="No attendance history available"
              description="Monthly attendance records will display once loaded."
            />
          ) : (
            <>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={attendanceHistory}
                    margin={{ top: 14, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF2F6" />
                    <XAxis
                      dataKey="month"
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
                    <ReferenceLine
                      y={75}
                      stroke="#287C78"
                      strokeDasharray="4 3"
                      strokeOpacity={0.75}
                      label={{
                        value: "75% target",
                        position: "insideTopRight",
                        fill: "#287C78",
                        fontSize: 10,
                        fontWeight: 600
                      }}
                    />
                    <Tooltip content={<AnalyticsTooltip seriesLabel="Attendance" />} />
                    <Line
                      type="monotone"
                      dataKey="percentage"
                      stroke={
                        attendanceDeclining ? DECLINING_LINE_COLOR : POSITIVE_LINE_COLOR
                      }
                      strokeWidth={2.5}
                      dot={{
                        r: 4,
                        fill: attendanceDeclining
                          ? DECLINING_LINE_COLOR
                          : POSITIVE_LINE_COLOR,
                        stroke: "#FFFFFF",
                        strokeWidth: 2
                      }}
                      activeDot={{
                        r: 6,
                        fill: attendanceDeclining
                          ? DECLINING_LINE_COLOR
                          : POSITIVE_LINE_COLOR
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="tabular-nums mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#EBF1F6]/65 px-4 py-2.5 text-xs text-[#526375]">
                <span>
                  Prior average:{" "}
                  <strong className="font-semibold text-[#173B57]">
                    {attendanceBaseline !== null ? `${attendanceBaseline}%` : "—"}
                  </strong>
                </span>
                <span>
                  Target:{" "}
                  <strong className="font-semibold text-[#287C78]">75%</strong>
                </span>
              </div>
            </>
          )}
        </div>

        {/* Academic Performance & CGPA Card */}
        <div className="min-w-0 rounded-[22px] bg-white p-6 shadow-[0_8px_28px_rgba(16,43,64,0.05)]">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-block rounded-full bg-[#E9F2F1] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#287C78]">
                Academics
              </span>
              <h3 className="mt-1.5 text-base font-bold text-[#173B57]">
                Academic Performance
              </h3>
              <p className="text-xs text-[#718096]">Term marks progression and CGPA standing</p>
            </div>
            <div className="text-right">
              <div className="tabular-nums flex flex-wrap items-center justify-end gap-2">
                <span className="text-lg font-bold text-[#173B57]">
                  {academic?.marksPercentage !== null &&
                  academic?.marksPercentage !== undefined
                    ? `${academic.marksPercentage}%`
                    : "—"}
                </span>
                {typeof academic?.cgpa === "number" && (
                  <span className="rounded-full bg-[#EBF1F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#173B57]">
                    CGPA {academic.cgpa.toFixed(2)}
                  </span>
                )}
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    academicsDeclining
                      ? "bg-[#FEF3F2] text-[#B42318]"
                      : "bg-[#E9F2F1] text-[#15803D]"
                  }`}
                >
                  {academicsDeclining ? "Declining" : "Stable"}
                </span>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="h-[220px] animate-pulse rounded-2xl bg-[#F5F7FA]" />
          ) : academicHistory.length === 0 ? (
            <EmptyState
              title="No semester history available"
              description="Academic marks progression will appear once term results are recorded."
            />
          ) : (
            <>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={academicHistory}
                    margin={{ top: 14, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF2F6" />
                    <XAxis
                      dataKey="term"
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
                    <ReferenceLine
                      y={60}
                      stroke="#173B57"
                      strokeDasharray="4 3"
                      strokeOpacity={0.45}
                      label={{
                        value: "60% benchmark",
                        position: "insideTopRight",
                        fill: "#173B57",
                        fontSize: 10,
                        fontWeight: 600
                      }}
                    />
                    <Tooltip content={<AnalyticsTooltip seriesLabel="Marks" />} />
                    <Line
                      type="monotone"
                      dataKey="marksPercentage"
                      stroke={
                        academicsDeclining ? DECLINING_LINE_COLOR : POSITIVE_LINE_COLOR
                      }
                      strokeWidth={2.5}
                      dot={{
                        r: 4,
                        fill: academicsDeclining
                          ? DECLINING_LINE_COLOR
                          : POSITIVE_LINE_COLOR,
                        stroke: "#FFFFFF",
                        strokeWidth: 2
                      }}
                      activeDot={{
                        r: 6,
                        fill: academicsDeclining
                          ? DECLINING_LINE_COLOR
                          : POSITIVE_LINE_COLOR
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="tabular-nums mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#E9F2F1]/70 px-4 py-2.5 text-xs text-[#526375]">
                <span>
                  Prior average:{" "}
                  <strong className="font-semibold text-[#173B57]">
                    {academicBaseline !== null ? `${academicBaseline}%` : "—"}
                  </strong>
                </span>
                <span>
                  Cumulative GPA:{" "}
                  <strong className="font-semibold text-[#287C78]">
                    {typeof academic?.cgpa === "number"
                      ? `${academic.cgpa.toFixed(2)} / 10.0`
                      : "—"}
                  </strong>
                </span>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Floating Early Warnings & Advisor Interventions */}
      <section className="rounded-[22px] bg-white p-6 shadow-[0_8px_28px_rgba(16,43,64,0.05)]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#173B57]">
              Early Warnings &amp; Advisor Support
            </h3>
            <p className="text-xs text-[#718096]">
              Academic notices and advisor interventions connected to your profile
            </p>
          </div>
          <div className="flex items-center gap-2">
            {activeWarnings.length > 0 && (
              <button
                type="button"
                onClick={() => navigate("/student/appointments")}
                className="rounded-xl bg-[#E9F2F1] px-3 py-1.5 text-xs font-semibold text-[#287C78] hover:bg-[#D7ECEA]"
              >
                Schedule Counselling
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate("/student/academics")}
              className="inline-flex items-center gap-1 rounded-xl bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#173B57] hover:bg-[#EBF1F6]"
            >
              View Academics
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="h-24 animate-pulse rounded-2xl bg-[#F5F7FA]" />
            <div className="h-24 animate-pulse rounded-2xl bg-[#F5F7FA]" />
          </div>
        ) : earlyWarnings.length === 0 && interventions.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="All indicators clear"
            description="Your attendance and academic records have no active early warnings."
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#718096]">
                Early Warnings
              </h4>
              {earlyWarnings.length === 0 ? (
                <p className="rounded-2xl bg-[#F5F7FA] p-4 text-xs text-[#718096]">
                  No early warnings recorded.
                </p>
              ) : (
                earlyWarnings.slice(0, 3).map(w => (
                  <div
                    key={w.warningId}
                    className={`rounded-2xl p-4 ${
                      w.riskLevel === "High"
                        ? "bg-[#FEF3F2]/80"
                        : w.riskLevel === "Medium"
                        ? "bg-[#FFFAEB]/90"
                        : "bg-[#F5F7FA]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="tabular-nums text-xs font-bold text-[#173B57]">
                        {w.warningId}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge value={w.riskLevel} />
                        <StatusBadge value={w.status} />
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#263746]">
                      {(w.reasons || []).join(" · ") || "Academic support review flagged"}
                    </p>
                    <p className="mt-2 text-[11px] text-[#718096]">
                      {formatDate(w.createdAt)} · {w.departmentId}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#718096]">
                Advisor Interventions
              </h4>
              {interventions.length === 0 ? (
                <p className="rounded-2xl bg-[#F5F7FA] p-4 text-xs text-[#718096]">
                  No advisor interventions are currently recorded.
                </p>
              ) : (
                interventions.slice(0, 3).map((item, idx) => (
                  <div
                    key={item._id || `${item.createdAt || idx}`}
                    className="rounded-2xl bg-[#E9F2F1]/75 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#173B57]">
                        {item.actionTaken}
                      </span>
                      {item.assignedTo && (
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#287C78]">
                          {item.assignedTo}
                        </span>
                      )}
                    </div>
                    {item.notes && (
                      <p className="mt-1.5 text-xs text-[#263746]">{item.notes}</p>
                    )}
                    {item.followUpDate && (
                      <p className="mt-2 text-[11px] text-[#526375]">
                        Follow-up scheduled: {formatDate(item.followUpDate)}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </section>

      {/* Support Requests & Counselling Appointments */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 rounded-[22px] bg-white p-6 shadow-[0_8px_28px_rgba(16,43,64,0.05)] lg:col-span-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#173B57]">
                Recent Support Requests
              </h3>
              <p className="tabular-nums text-xs text-[#718096]">
                {openRequests.length} open · {resolvedRequestsCount} resolved
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/student/requests")}
              className="inline-flex items-center gap-1 rounded-xl bg-[#E9F2F1] px-3 py-1.5 text-xs font-semibold text-[#287C78] hover:bg-[#D7ECEA]"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="h-14 animate-pulse rounded-2xl bg-[#F5F7FA]" />
              <div className="h-14 animate-pulse rounded-2xl bg-[#F5F7FA]" />
            </div>
          ) : supportRequests.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No support requests submitted"
              description="Submit a ticket anytime for academic, LMS, hostel, or financial assistance."
              action={
                <button
                  type="button"
                  onClick={() => navigate("/student/report")}
                  className="rounded-xl bg-[#287C78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1F6360]"
                >
                  Submit Request
                </button>
              }
            />
          ) : (
            <ul className="space-y-2.5">
              {supportRequests.slice(0, 4).map(r => (
                <li
                  key={r.requestId}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#F5F7FA]/85 px-4 py-3 transition-colors hover:bg-[#EBF1F6]/70"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#173B57]">
                      {r.title}
                    </p>
                    <p className="tabular-nums mt-0.5 text-[11px] text-[#718096]">
                      {r.requestId} · {r.departmentId} · {formatRelativeTime(r.createdAt)}
                    </p>
                  </div>
                  <StatusBadge value={r.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="min-w-0 rounded-[22px] bg-white p-6 shadow-[0_8px_28px_rgba(16,43,64,0.05)] lg:col-span-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#173B57]">
                Counselling Appointments
              </h3>
              <p className="tabular-nums text-xs text-[#718096]">
                {pendingAppointments.length} pending · {appointments.length} total
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/student/appointments")}
              className="inline-flex items-center gap-1 rounded-xl bg-[#E9F2F1] px-3 py-1.5 text-xs font-semibold text-[#287C78] hover:bg-[#D7ECEA]"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="h-14 animate-pulse rounded-2xl bg-[#F5F7FA]" />
              <div className="h-14 animate-pulse rounded-2xl bg-[#F5F7FA]" />
            </div>
          ) : appointments.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No counselling appointments"
              description="Schedule a confidential session for academic or personal support."
              action={
                <button
                  type="button"
                  onClick={() => navigate("/student/appointments")}
                  className="rounded-xl bg-[#173B57] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102B40]"
                >
                  Book Session
                </button>
              }
            />
          ) : (
            <ul className="space-y-2.5">
              {appointments.slice(0, 4).map(a => (
                <li
                  key={a.appointmentId}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#F5F7FA]/85 px-4 py-3 transition-colors hover:bg-[#EBF1F6]/70"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#173B57]">
                      {a.reason || "Counselling Session"}
                    </p>
                    <p className="tabular-nums mt-0.5 truncate text-[11px] text-[#718096]">
                      {a.appointmentId} ·{" "}
                      {a.scheduledAt
                        ? formatDateTime(a.scheduledAt)
                        : `Preferred ${formatDate(a.preferredDate)}`}
                      {" · "}
                      {formatCounsellorName(a.counsellorName, a.status)}
                    </p>
                  </div>
                  <StatusBadge value={a.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
