import { Award, BookOpen, Percent, ShieldAlert, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { useStudentPortal } from "../../context/StudentContext";
import { Card } from "../../components/common/Card";
import { StatCard } from "../../components/common/StatCard";
import { DataTable } from "../../components/common/DataTable";
import { StatusBadge } from "../../components/common/StatusBadge";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorAlert } from "../../components/admin/ErrorAlert";
import { StudentContextBar } from "../../components/student/StudentContextBar";

function HistoryTooltip({ active, payload, label, suffix = "%", metricLabel = "Value" }) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];
  return (
    <div className="rounded-lg border border-[#E5EAF0] bg-white px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-[#173B57]">{label}</p>
      <p className="tabular-nums mt-1 text-[#718096]">
        {metricLabel}: <strong className="font-semibold text-[#263746]">{entry.value}{suffix}</strong>
      </p>
      {entry.payload?.sgpa !== undefined && entry.payload?.sgpa !== null && (
        <p className="tabular-nums text-[#718096]">
          Term SGPA: <strong className="font-semibold text-[#287C78]">{entry.payload.sgpa.toFixed(2)}</strong>
        </p>
      )}
    </div>
  );
}

export function StudentAcademicsPage() {
  const { profile, loading, error, reload } = useStudentPortal();

  const student = profile?.student;
  const academic = profile?.academicDetails;
  const department = profile?.department;

  const attendanceHistory = academic?.attendanceHistory || [];
  const academicHistory = academic?.academicHistory || [];

  const comparisonData = academic
    ? [
        { name: "Attendance", value: academic.attendancePercentage ?? 0, fill: "#173B57" },
        { name: "Overall Marks", value: academic.marksPercentage ?? 0, fill: "#287C78" }
      ]
    : [];

  const termColumns = [
    {
      key: "term",
      label: "Term",
      render: row => <strong className="font-semibold text-[#173B57]">{row.term}</strong>
    },
    {
      key: "marksPercentage",
      label: "Marks %",
      render: row => (
        <div className="flex items-center gap-2.5">
          <div className="h-2 w-24 overflow-hidden rounded-full bg-[#E5EAF0]">
            <div
              className="h-full rounded-full bg-[#287C78]"
              style={{ width: `${Math.max(0, Math.min(100, row.marksPercentage || 0))}%` }}
            />
          </div>
          <span className="tabular-nums font-semibold text-[#263746]">
            {row.marksPercentage}%
          </span>
        </div>
      )
    },
    {
      key: "sgpa",
      label: "Term SGPA",
      render: row => (
        <span className="tabular-nums font-semibold text-[#173B57]">
          {typeof row.sgpa === "number" ? `${row.sgpa.toFixed(2)} / 10` : "—"}
        </span>
      )
    }
  ];

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-[#173B57]">My Academic Progress</h2>
        <p className="mt-0.5 text-xs text-[#718096]">
          Track semester enrollment, attendance history, aggregate marks, and CGPA standing.
        </p>
      </div>

      <StudentContextBar />

      <ErrorAlert message={error} onRetry={reload} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Attendance Percentage"
          value={
            academic?.attendancePercentage !== null && academic?.attendancePercentage !== undefined
              ? `${academic.attendancePercentage}%`
              : "—"
          }
          meta="Minimum recommended: 75%"
          icon={Percent}
          tone="navy"
          loading={loading}
        />
        <StatCard
          label="Average Marks"
          value={
            academic?.marksPercentage !== null && academic?.marksPercentage !== undefined
              ? `${academic.marksPercentage}%`
              : "—"
          }
          meta="Current semester aggregate"
          icon={Award}
          tone="teal"
          loading={loading}
        />
        <StatCard
          label="Cumulative GPA"
          value={typeof academic?.cgpa === "number" ? academic.cgpa.toFixed(2) : "—"}
          meta={academic?.course ? `Out of 10.0 · Sem ${academic.semester}` : "Cumulative scale 10.0"}
          icon={TrendingUp}
          tone="navy"
          loading={loading}
        />
        <StatCard
          label="Risk Indicator"
          value={academic?.riskLevel || "—"}
          meta="Computed from attendance & marks"
          icon={ShieldAlert}
          tone={academic?.riskLevel === "High" ? "risk" : academic?.riskLevel === "Medium" ? "warn" : "teal"}
          loading={loading}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card
          className="min-w-0 lg:col-span-6"
          title="Attendance History"
          subtitle="Monthly attendance progression across recent term"
        >
          {loading ? (
            <div className="h-56 animate-pulse rounded-lg bg-[#F5F7FA]" />
          ) : attendanceHistory.length > 0 ? (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={attendanceHistory} margin={{ top: 10, right: 16, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5EAF0" />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#718096" }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={v => `${v}%`}
                    tick={{ fontSize: 11, fill: "#718096" }}
                  />
                  <Tooltip content={<HistoryTooltip metricLabel="Attendance" />} />
                  <Line
                    type="monotone"
                    dataKey="percentage"
                    stroke="#173B57"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#173B57", strokeWidth: 2, stroke: "#FFFFFF" }}
                    activeDot={{ r: 6, fill: "#287C78" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : comparisonData.length === 0 ? (
            <EmptyState
              title="No attendance history available"
              description="Monthly attendance records will appear once loaded."
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5EAF0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#718096" }} />
                  <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#718096" }} />
                  <Tooltip content={<HistoryTooltip metricLabel="Percentage" />} />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={56}>
                    {comparisonData.map(item => (
                      <Cell key={item.name} fill={item.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card
          className="min-w-0 lg:col-span-6"
          title="Semester Academic Performance"
          subtitle="Term-by-term aggregate marks and SGPA progression"
        >
          {loading ? (
            <div className="h-56 animate-pulse rounded-lg bg-[#F5F7FA]" />
          ) : academicHistory.length === 0 ? (
            <EmptyState
              title="No semester history available"
              description="Historical term marks will appear once semester records are populated."
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={academicHistory} margin={{ top: 10, right: 16, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5EAF0" />
                  <XAxis
                    dataKey="term"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#718096" }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={v => `${v}%`}
                    tick={{ fontSize: 11, fill: "#718096" }}
                  />
                  <Tooltip content={<HistoryTooltip metricLabel="Marks" />} />
                  <Bar
                    dataKey="marksPercentage"
                    name="Marks %"
                    fill="#287C78"
                    maxBarSize={40}
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card
          className="lg:col-span-7"
          title="Semester Record Breakdown"
          subtitle="Aggregate marks percentage and SGPA per enrolled term"
        >
          <DataTable
            columns={termColumns}
            rows={academicHistory}
            loading={loading}
            emptyMessage="No semester history recorded."
            rowKey={row => row.term}
          />
        </Card>

        <Card
          className="lg:col-span-5"
          title="Enrollment Details"
          subtitle="Verified student registration and department metadata"
        >
          {loading ? (
            <div className="h-44 animate-pulse rounded-lg bg-[#F5F7FA]" />
          ) : !student ? (
            <EmptyState title="Unavailable" description="Student details could not be loaded." />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-3">
                <span className="block text-[11px] text-[#718096]">Student ID</span>
                <strong className="tabular-nums mt-0.5 block text-sm text-[#173B57]">
                  {student.studentId}
                </strong>
              </div>
              <div className="rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-3">
                <span className="block text-[11px] text-[#718096]">Program / Course</span>
                <strong className="mt-0.5 block text-sm text-[#173B57]">{student.course}</strong>
              </div>
              <div className="rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-3">
                <span className="block text-[11px] text-[#718096]">Department</span>
                <strong className="mt-0.5 block text-sm text-[#173B57]">
                  {department?.name || student.departmentId || "—"}
                </strong>
              </div>
              <div className="rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-3">
                <span className="block text-[11px] text-[#718096]">Current Standing</span>
                <div className="mt-1 flex items-center gap-2">
                  <StatusBadge value={student.riskLevel} />
                  {typeof academic?.cgpa === "number" && (
                    <span className="tabular-nums text-xs font-semibold text-[#173B57]">
                      CGPA {academic.cgpa.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}
