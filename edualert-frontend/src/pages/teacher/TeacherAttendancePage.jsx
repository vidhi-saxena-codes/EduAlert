import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Percent } from "lucide-react";
import { adminApi } from "../../services/adminApi";
import { useDebounce } from "../../hooks/useDebounce";
import { useDepartments } from "../../hooks/useDepartments";
import { StatCard } from "../../components/common/StatCard";
import { DataTable } from "../../components/common/DataTable";
import { FilterBar } from "../../components/common/FilterBar";
import { StatusBadge } from "../../components/common/StatusBadge";
import { ErrorAlert } from "../../components/admin/ErrorAlert";

function getAttendanceStatus(pct) {
  if (pct === null || pct === undefined) return { label: "No Data", badge: "Neutral" };
  if (pct < 60) return { label: "Critical", badge: "High" };
  if (pct < 75) return { label: "Needs Review", badge: "Medium" };
  return { label: "Good", badge: "Low" };
}

export function TeacherAttendancePage() {
  const navigate = useNavigate();
  const { departments } = useDepartments();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);
  const [departmentId, setDepartmentId] = useState("");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit: 10 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (departmentId) params.departmentId = departmentId;
      const res = await adminApi.getStudents(params);
      setRows(res.data?.students || []);
      setPagination(res.data?.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, departmentId]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const withAttendance = rows.filter(s => typeof s.attendancePercentage === "number");
  const avgPageAttendance =
    withAttendance.length > 0
      ? `${Math.round(
          withAttendance.reduce((acc, s) => acc + s.attendancePercentage, 0) /
            withAttendance.length
        )}%`
      : "—";
  const belowThreshold = withAttendance.filter(s => s.attendancePercentage < 75).length;
  const goodStanding = withAttendance.filter(s => s.attendancePercentage >= 75).length;

  const columns = [
    {
      key: "name",
      label: "Student",
      render: s => (
        <div>
          <strong className="font-semibold text-[#173B57]">{s.name}</strong>
          <span className="block text-[11px] text-[#6C7C8C]">
            {s.course} · Sem {s.semester}
          </span>
        </div>
      )
    },
    { key: "studentId", label: "Student ID" },
    {
      key: "departmentId",
      label: "Department",
      render: s => s.departmentId || "—"
    },
    {
      key: "attendancePercentage",
      label: "Attendance",
      render: s => {
        const pct = s.attendancePercentage;
        if (pct === null || pct === undefined) return "—";
        const barColor =
          pct < 60 ? "bg-[#B42318]" : pct < 75 ? "bg-[#D97706]" : "bg-[#287C78]";
        return (
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
              <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
            </div>
            <span className="text-xs font-semibold text-[#263746]">{pct}%</span>
          </div>
        );
      }
    },
    {
      key: "indicator",
      label: "Indicator",
      render: s => {
        const status = getAttendanceStatus(s.attendancePercentage);
        return (
          <div className="flex items-center gap-1.5">
            <StatusBadge value={status.badge} />
            <span className="text-xs text-[#526375]">{status.label}</span>
          </div>
        );
      }
    },
    {
      key: "actions",
      label: "Action",
      render: s => (
        <button
          type="button"
          onClick={() =>
            navigate(`/teacher/referrals?studentId=${encodeURIComponent(s.studentId)}`)
          }
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#173B57] hover:bg-slate-50"
        >
          Refer Student
        </button>
      )
    }
  ];

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-[#173B57]">Attendance Monitoring</h2>
        <p className="mt-0.5 text-xs text-[#6C7C8C]">
          Identify students below attendance thresholds who may benefit from support.
        </p>
      </div>

      <ErrorAlert message={error} onRetry={loadStudents} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Page Average Attendance"
          value={error ? "—" : avgPageAttendance}
          meta={`Computed from ${withAttendance.length} displayed student(s)`}
          icon={Percent}
          tone="navy"
          loading={loading}
        />
        <StatCard
          label="Below 75% Threshold"
          value={error ? "—" : belowThreshold}
          meta="Critical (<60%) or review (<75%)"
          icon={AlertTriangle}
          tone="warn"
          loading={loading}
        />
        <StatCard
          label="Good Standing (≥75%)"
          value={error ? "—" : goodStanding}
          meta="Meeting attendance requirement"
          icon={CheckCircle2}
          tone="teal"
          loading={loading}
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <FilterBar
          searchValue={search}
          onSearchChange={val => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search by name, student ID, or department..."
        >
          <select
            aria-label="Filter by department"
            value={departmentId}
            onChange={e => {
              setDepartmentId(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            <option value="">All Departments</option>
            {departments.map(d => (
              <option key={d.departmentId} value={d.departmentId}>
                {d.name}
              </option>
            ))}
          </select>
        </FilterBar>

        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          emptyMessage="No student attendance records found."
          pagination={pagination}
          onPageChange={setPage}
          rowKey={s => s.studentId}
        />
      </div>
    </section>
  );
}
