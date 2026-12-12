import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { adminApi } from "../../services/adminApi";
import { useDebounce } from "../../hooks/useDebounce";
import { useDepartments } from "../../hooks/useDepartments";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { useToast } from "../../hooks/useToast";
import { DataTable } from "../../components/common/DataTable";
import { FilterBar } from "../../components/common/FilterBar";
import { StatusBadge } from "../../components/common/StatusBadge";
import { ErrorAlert } from "../../components/admin/ErrorAlert";
import { ReferralDetailModal } from "../../components/admin/AdminModals";
import { formatDate } from "../../utils/dateFormat";

const INPUT_CLS =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#263746] focus:border-[#287C78] focus:outline-none";
const LABEL_CLS = "block text-xs font-semibold text-[#263746] mb-1";

export function TeacherReferralsPage() {
  const [searchParams] = useSearchParams();
  const { addToast } = useToast();
  const { departments } = useDepartments();
  const [savedTeacherName, setSavedTeacherName] = useLocalStorage(
    "edualert_teacher_name",
    "Faculty Advisor"
  );
  const initialTeacherName = /^dr\.?\s*teacher$/i.test(String(savedTeacherName || "").trim())
    ? "Faculty Advisor"
    : savedTeacherName;

  const preselectedStudent = searchParams.get("studentId") || "";
  const preselectedDept = searchParams.get("departmentId") || "";

  const [studentOptions, setStudentOptions] = useState([]);
  const [form, setForm] = useState({
    teacherName: initialTeacherName || "",
    studentId: preselectedStudent,
    departmentId: preselectedDept,
    reason: ""
  });
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);
  const [statusFilter, setStatusFilter] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [detailReferralId, setDetailReferralId] = useState(null);

  useEffect(() => {
    setForm(prev => ({
      ...prev,
      studentId: preselectedStudent || prev.studentId,
      departmentId: preselectedDept || prev.departmentId
    }));
  }, [preselectedStudent, preselectedDept]);

  useEffect(() => {
    let active = true;
    adminApi
      .getStudents({ page: 1, limit: 100 })
      .then(res => {
        if (active) setStudentOptions(res.data?.students || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const loadReferrals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit: 10, sortBy: "createdAt", order: "desc" };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (statusFilter) params.status = statusFilter;
      if (deptFilter) params.departmentId = deptFilter;
      const res = await adminApi.getReferrals(params);
      setRows(res.data?.referrals || []);
      setPagination(res.data?.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, deptFilter]);

  useEffect(() => {
    loadReferrals();
  }, [loadReferrals]);

  const handleSubmit = async e => {
    e.preventDefault();
    setSubmitting(true);
    const teacherName = form.teacherName.trim();
    try {
      await adminApi.createReferral({
        studentId: form.studentId,
        teacherName,
        departmentId: form.departmentId,
        reason: form.reason.trim()
      });
      setSavedTeacherName(teacherName);
      addToast("Student referral submitted successfully.");
      setForm(prev => ({
        ...prev,
        studentId: "",
        departmentId: "",
        reason: ""
      }));
      setPage(1);
      loadReferrals();
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: "referralId",
      label: "Referral ID",
      render: r => (
        <div>
          <strong className="font-semibold text-[#173B57]">{r.referralId}</strong>
          <span className="block text-[11px] text-[#6C7C8C]">{formatDate(r.createdAt)}</span>
        </div>
      )
    },
    {
      key: "studentName",
      label: "Student",
      render: r => (
        <div>
          <strong className="font-semibold text-[#263746]">
            {r.student?.name || r.studentName}
          </strong>
          <span className="block text-[11px] text-[#6C7C8C]">{r.studentId}</span>
        </div>
      )
    },
    { key: "teacherName", label: "Referred By" },
    {
      key: "departmentId",
      label: "Department",
      render: r => r.department?.name || r.departmentId
    },
    {
      key: "reason",
      label: "Reason",
      render: r => (
        <span className="line-clamp-2 max-w-xs text-xs text-[#526375]">{r.reason}</span>
      )
    },
    {
      key: "status",
      label: "Status",
      render: r => <StatusBadge value={r.status} />
    },
    {
      key: "actions",
      label: "Details",
      render: r => (
        <button
          type="button"
          onClick={() => setDetailReferralId(r.referralId)}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#173B57] hover:bg-slate-50"
        >
          View
        </button>
      )
    }
  ];

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-[#173B57]">Student Support Referrals</h2>
        <p className="mt-0.5 text-xs text-[#6C7C8C]">
          Refer a student to a university support department and track referral status.
        </p>
      </div>

      {/* Submit Referral Form */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="mb-4 text-[15px] font-bold text-[#173B57]">Submit New Referral</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="tRefName" className={LABEL_CLS}>Faculty Name</label>
              <input
                id="tRefName"
                type="text"
                required
                maxLength={120}
                placeholder="Enter faculty advisor name"
                value={form.teacherName}
                onChange={e => setForm({ ...form, teacherName: e.target.value })}
                className={INPUT_CLS}
              />
            </div>

            <div>
              <label htmlFor="tRefStudent" className={LABEL_CLS}>Select Student</label>
              <select
                id="tRefStudent"
                required
                value={form.studentId}
                onChange={e => setForm({ ...form, studentId: e.target.value })}
                className={INPUT_CLS}
              >
                <option value="">Select Student</option>
                {studentOptions.map(s => (
                  <option key={s.studentId} value={s.studentId}>
                    {s.name} ({s.studentId})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tRefDept" className={LABEL_CLS}>Support Department</label>
              <select
                id="tRefDept"
                required
                value={form.departmentId}
                onChange={e => setForm({ ...form, departmentId: e.target.value })}
                className={INPUT_CLS}
              >
                <option value="">Select Department</option>
                {departments.map(d => (
                  <option key={d.departmentId} value={d.departmentId}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="tRefReason" className={LABEL_CLS}>Reason for Referral</label>
              <textarea
                id="tRefReason"
                rows={3}
                required
                maxLength={1500}
                placeholder="Describe the academic, attendance, or wellbeing concern..."
                value={form.reason}
                onChange={e => setForm({ ...form, reason: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#287C78] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1F6360] disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Referral →"}
          </button>
        </form>
      </div>

      <ErrorAlert message={error} onRetry={loadReferrals} />

      {/* Referral History & Status Tracking */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-[15px] font-bold text-[#173B57]">Referral History &amp; Status</h3>

        <FilterBar
          searchValue={search}
          onSearchChange={val => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search by referral ID, student ID, student or teacher name..."
        >
          <select
            aria-label="Filter by referral status"
            value={statusFilter}
            onChange={e => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Under Review">Under Review</option>
            <option value="Resolved">Resolved</option>
            <option value="Dismissed">Dismissed</option>
          </select>

          <select
            aria-label="Filter by department"
            value={deptFilter}
            onChange={e => {
              setDeptFilter(e.target.value);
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
          emptyMessage="No referrals submitted yet."
          pagination={pagination}
          onPageChange={setPage}
          rowKey={r => r.referralId}
        />
      </div>

      <ReferralDetailModal
        referralId={detailReferralId}
        onClose={() => setDetailReferralId(null)}
      />
    </section>
  );
}
