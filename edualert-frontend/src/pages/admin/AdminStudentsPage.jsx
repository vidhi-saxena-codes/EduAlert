import { useState, useEffect, useCallback } from "react";
import { adminApi } from "../../services/adminApi";
import { useDebounce } from "../../hooks/useDebounce";
import { useDepartments } from "../../hooks/useDepartments";
import { DataTable } from "../../components/common/DataTable";
import { FilterBar } from "../../components/common/FilterBar";
import { StatusBadge } from "../../components/common/StatusBadge";
import { ErrorAlert } from "../../components/admin/ErrorAlert";
import {
  CreateStudentModal,
  EditStudentModal,
  StudentProfileModal
} from "../../components/admin/AdminModals";

export function AdminStudentsPage() {
  const { departments } = useDepartments();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);
  const [departmentId, setDepartmentId] = useState("");
  const [riskLevel, setRiskLevel] = useState("");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [profileStudentId, setProfileStudentId] = useState(null);
  const [editStudentId, setEditStudentId] = useState(null);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit: 10 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (departmentId) params.departmentId = departmentId;
      if (riskLevel) params.riskLevel = riskLevel;
      const res = await adminApi.getStudents(params);
      setRows(res.data?.students || []);
      setPagination(res.data?.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, departmentId, riskLevel]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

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
      render: s =>
        s.attendancePercentage !== null && s.attendancePercentage !== undefined
          ? `${s.attendancePercentage}%`
          : "—"
    },
    {
      key: "marksPercentage",
      label: "Marks",
      render: s =>
        s.marksPercentage !== null && s.marksPercentage !== undefined
          ? `${s.marksPercentage}%`
          : "—"
    },
    {
      key: "supportRequestCount",
      label: "Requests",
      render: s => s.supportRequestCount ?? 0
    },
    {
      key: "riskLevel",
      label: "Risk",
      render: s => <StatusBadge value={s.riskLevel} />
    },
    {
      key: "actions",
      label: "Actions",
      render: s => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setProfileStudentId(s.studentId)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#173B57] hover:bg-slate-50"
          >
            Profile
          </button>
          <button
            type="button"
            onClick={() => setEditStudentId(s.studentId)}
            className="rounded-md border border-slate-200 bg-[#F5F7FA] px-2.5 py-1 text-[11px] font-semibold text-[#526375] hover:bg-[#EBF1F6] hover:text-[#173B57]"
          >
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#173B57]">Student Management</h2>
          <p className="mt-0.5 text-xs text-[#6C7C8C]">
            Search, filter, and review student academic and support risk indicators.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="rounded-lg bg-[#173B57] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#102B40]"
        >
          + Add Student
        </button>
      </div>

      <ErrorAlert message={error} onRetry={loadStudents} />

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

          <select
            aria-label="Filter by risk level"
            value={riskLevel}
            onChange={e => {
              setRiskLevel(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            <option value="">All Risk Levels</option>
            <option value="High">High Risk</option>
            <option value="Medium">Medium Risk</option>
            <option value="Low">Low Risk</option>
          </select>
        </FilterBar>

        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          emptyMessage="No matching students found."
          pagination={pagination}
          onPageChange={setPage}
          rowKey={s => s.studentId}
        />
      </div>

      <CreateStudentModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        departments={departments}
        onSuccess={loadStudents}
      />
      <StudentProfileModal
        studentId={profileStudentId}
        onClose={() => setProfileStudentId(null)}
      />
      <EditStudentModal
        studentId={editStudentId}
        onClose={() => setEditStudentId(null)}
        departments={departments}
        onSuccess={loadStudents}
      />
    </section>
  );
}
