import { useState, useEffect, useCallback } from "react";
import { adminApi } from "../../services/adminApi";
import { useDebounce } from "../../hooks/useDebounce";
import { useDepartments } from "../../hooks/useDepartments";
import { useToast } from "../../hooks/useToast";
import { DataTable } from "../../components/common/DataTable";
import { FilterBar } from "../../components/common/FilterBar";
import { StatusBadge } from "../../components/common/StatusBadge";
import { ErrorAlert } from "../../components/admin/ErrorAlert";
import { WarningInterventionsModal } from "../../components/admin/AdminModals";
import { formatDate } from "../../utils/dateFormat";

export function AdminEarlyWarningsPage() {
  const { departments } = useDepartments();
  const { addToast } = useToast();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);
  const [riskLevel, setRiskLevel] = useState("");
  const [status, setStatus] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedWarningId, setSelectedWarningId] = useState(null);

  const loadWarnings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit: 10 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (riskLevel) params.riskLevel = riskLevel;
      if (status) params.status = status;
      if (departmentId) params.departmentId = departmentId;
      const res = await adminApi.getEarlyWarnings(params);
      setRows(res.data?.earlyWarnings || []);
      setPagination(res.data?.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, riskLevel, status, departmentId]);

  useEffect(() => {
    loadWarnings();
  }, [loadWarnings]);

  const handleStatusChange = async (warningId, nextStatus) => {
    try {
      await adminApi.updateEarlyWarning(warningId, { status: nextStatus });
      addToast(`Warning ${warningId} updated to ${nextStatus}.`);
      loadWarnings();
    } catch (err) {
      addToast(err.message, "error");
      loadWarnings();
    }
  };

  const columns = [
    {
      key: "warningId",
      label: "Warning ID",
      render: w => (
        <div>
          <strong className="font-semibold text-[#173B57]">{w.warningId}</strong>
          <span className="block text-[11px] text-[#6C7C8C]">{formatDate(w.createdAt)}</span>
        </div>
      )
    },
    {
      key: "studentId",
      label: "Student",
      render: w => (
        <div>
          <strong className="font-semibold text-[#263746]">
            {w.student?.name || w.studentId}
          </strong>
          <span className="block text-[11px] text-[#6C7C8C]">{w.studentId}</span>
        </div>
      )
    },
    {
      key: "departmentId",
      label: "Department",
      render: w => w.department?.name || w.departmentId
    },
    {
      key: "reasons",
      label: "Reasons",
      render: w => (
        <span className="text-xs text-[#526375]">{(w.reasons || []).join(", ") || "—"}</span>
      )
    },
    {
      key: "riskLevel",
      label: "Risk",
      render: w => <StatusBadge value={w.riskLevel} />
    },
    {
      key: "status",
      label: "Status",
      render: w => (
        <select
          aria-label={`Update status for ${w.warningId}`}
          value={w.status}
          onChange={e => handleStatusChange(w.warningId, e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-[#263746] focus:border-[#287C78] focus:outline-none"
        >
          {["Active", "Acknowledged", "Resolved", "Dismissed"].map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      )
    },
    {
      key: "actions",
      label: "Interventions",
      render: w => (
        <button
          type="button"
          onClick={() => setSelectedWarningId(w.warningId)}
          className="rounded-md bg-[#287C78] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1F6360]"
        >
          Interventions
        </button>
      )
    }
  ];

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-[#173B57]">Early Warning System</h2>
        <p className="mt-0.5 text-xs text-[#6C7C8C]">
          Monitor student risk flags, update warning status, and record interventions.
        </p>
      </div>

      <div className="rounded-xl border border-[#FEDF89] border-l-4 border-l-[#B54708] bg-[#FFFAEB] px-4 py-3">
        <strong className="text-xs font-bold text-[#B54708]">Early intervention matters</strong>
        <p className="mt-0.5 text-xs text-[#526375]">
          Risk indicators reflect attendance, academic performance, and departmental flags to support timely student outreach.
        </p>
      </div>

      <ErrorAlert message={error} onRetry={loadWarnings} />

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <FilterBar
          searchValue={search}
          onSearchChange={val => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search by student ID or name..."
        >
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
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={e => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Acknowledged">Acknowledged</option>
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
        </FilterBar>

        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          emptyMessage="No early warnings match the selected filters."
          pagination={pagination}
          onPageChange={setPage}
          rowKey={w => w.warningId}
        />
      </div>

      <WarningInterventionsModal
        warningId={selectedWarningId}
        onClose={() => setSelectedWarningId(null)}
        onSuccess={loadWarnings}
      />
    </section>
  );
}
