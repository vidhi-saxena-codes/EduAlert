import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { adminApi } from "../../services/adminApi";
import { useDebounce } from "../../hooks/useDebounce";
import { useDepartments } from "../../hooks/useDepartments";
import { DataTable } from "../../components/common/DataTable";
import { FilterBar } from "../../components/common/FilterBar";
import { StatusBadge } from "../../components/common/StatusBadge";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorAlert } from "../../components/admin/ErrorAlert";

function getPerformanceLabel(marks) {
  if (marks === null || marks === undefined) return "No Data";
  if (marks < 40) return "Needs Support";
  if (marks < 60) return "Needs Improvement";
  return "Good";
}

export function TeacherPerformancePage() {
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

  const chartData = rows
    .filter(s => typeof s.marksPercentage === "number")
    .map(s => ({
      name: s.name.split(" ")[0],
      marks: s.marksPercentage,
      fill: s.marksPercentage < 40 ? "#B42318" : s.marksPercentage < 60 ? "#D97706" : "#287C78"
    }));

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
      key: "marksPercentage",
      label: "Marks",
      render: s =>
        s.marksPercentage !== null && s.marksPercentage !== undefined
          ? `${s.marksPercentage}%`
          : "—"
    },
    {
      key: "performance",
      label: "Performance",
      render: s => getPerformanceLabel(s.marksPercentage)
    },
    {
      key: "riskLevel",
      label: "Risk",
      render: s => <StatusBadge value={s.riskLevel} />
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
        <h2 className="text-lg font-bold text-[#173B57]">Academic Performance</h2>
        <p className="mt-0.5 text-xs text-[#6C7C8C]">
          Review recorded student marks and identify students who may need academic guidance.
        </p>
      </div>

      <ErrorAlert message={error} onRetry={loadStudents} />

      <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-1 text-[15px] font-bold text-[#173B57]">Marks Overview (Current Page)</h3>
        <p className="mb-4 text-xs text-[#6C7C8C]">
          Color-coded by academic threshold (&lt;40% support needed, 40–59% improvement, ≥60% good)
        </p>

        {loading ? (
          <div className="h-52 animate-pulse rounded-lg bg-slate-100" />
        ) : chartData.length === 0 ? (
          <EmptyState
            title="No marks data available"
            description="Marks percentages will chart once student academic records are loaded."
          />
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#526375" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#526375" }} />
                <Tooltip formatter={v => [`${v}%`, "Marks"]} />
                <Bar dataKey="marks" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, idx) => (
                    <Cell key={`${entry.name}-${idx}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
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
          emptyMessage="No student performance records found."
          pagination={pagination}
          onPageChange={setPage}
          rowKey={s => s.studentId}
        />
      </div>
    </section>
  );
}
