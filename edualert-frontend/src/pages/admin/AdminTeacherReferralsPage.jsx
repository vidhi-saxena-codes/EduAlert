import { useState, useEffect, useCallback } from "react";
import { adminApi } from "../../services/adminApi";
import { useDebounce } from "../../hooks/useDebounce";
import { useDepartments } from "../../hooks/useDepartments";
import { useToast } from "../../hooks/useToast";
import { DataTable } from "../../components/common/DataTable";
import { FilterBar } from "../../components/common/FilterBar";
import { StatusBadge } from "../../components/common/StatusBadge";
import { ErrorAlert } from "../../components/admin/ErrorAlert";
import {
  CreateReferralModal,
  EditReferralModal,
  ReferralDetailModal
} from "../../components/admin/AdminModals";
import { formatDate } from "../../utils/dateFormat";

export function AdminTeacherReferralsPage() {
  const { departments } = useDepartments();
  const { addToast } = useToast();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);
  const [status, setStatus] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [sortOption, setSortOption] = useState("createdAt:desc");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [detailReferralId, setDetailReferralId] = useState(null);
  const [editReferral, setEditReferral] = useState(null);

  const loadReferrals = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [sortBy, order] = sortOption.split(":");
    try {
      const params = { page, limit: 10, sortBy, order };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (status) params.status = status;
      if (departmentId) params.departmentId = departmentId;
      const res = await adminApi.getReferrals(params);
      setRows(res.data?.referrals || []);
      setPagination(res.data?.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, departmentId, sortOption]);

  useEffect(() => {
    loadReferrals();
  }, [loadReferrals]);

  const handleQuickStatus = async (referralId, nextStatus) => {
    try {
      await adminApi.updateReferral(referralId, { status: nextStatus });
      addToast(`Referral ${referralId} updated to ${nextStatus}.`);
      loadReferrals();
    } catch (err) {
      addToast(err.message, "error");
      loadReferrals();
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
    { key: "teacherName", label: "Teacher" },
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
      label: "Actions",
      render: r => (
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label={`Update status for ${r.referralId}`}
            value={r.status}
            onChange={e => handleQuickStatus(r.referralId, e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            {["Pending", "Under Review", "Resolved", "Dismissed"].map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setDetailReferralId(r.referralId)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#173B57] hover:bg-slate-50"
          >
            View
          </button>
          <button
            type="button"
            onClick={() => setEditReferral(r)}
            className="rounded-md border border-slate-200 bg-[#F5F7FA] px-2.5 py-1 text-[11px] font-semibold text-[#526375] hover:bg-[#EBF1F6] hover:text-[#173B57]"
          >
            Update
          </button>
        </div>
      )
    }
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#173B57]">Teacher Referrals</h2>
          <p className="mt-0.5 text-xs text-[#6C7C8C]">
            Review, assign, and update faculty-submitted student support referrals.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="rounded-lg bg-[#287C78] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1F6360]"
        >
          + Log Referral
        </button>
      </div>

      <ErrorAlert message={error} onRetry={loadReferrals} />

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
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
            value={status}
            onChange={e => {
              setStatus(e.target.value);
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
            aria-label="Sort referrals"
            value={sortOption}
            onChange={e => {
              setSortOption(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            <option value="createdAt:desc">Newest First</option>
            <option value="createdAt:asc">Oldest First</option>
            <option value="teacherName:asc">Teacher Name (A–Z)</option>
          </select>
        </FilterBar>

        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          emptyMessage="No teacher referrals match the selected filters."
          pagination={pagination}
          onPageChange={setPage}
          rowKey={r => r.referralId}
        />
      </div>

      <CreateReferralModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        departments={departments}
        onSuccess={loadReferrals}
      />
      <ReferralDetailModal
        referralId={detailReferralId}
        onClose={() => setDetailReferralId(null)}
      />
      <EditReferralModal
        referral={editReferral}
        onClose={() => setEditReferral(null)}
        departments={departments}
        onSuccess={loadReferrals}
      />
    </section>
  );
}
