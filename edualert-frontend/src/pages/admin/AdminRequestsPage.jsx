import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { adminApi } from "../../services/adminApi";
import { useDebounce } from "../../hooks/useDebounce";
import { useDepartments } from "../../hooks/useDepartments";
import { useToast } from "../../hooks/useToast";
import { DataTable } from "../../components/common/DataTable";
import { FilterBar } from "../../components/common/FilterBar";
import { StatusBadge } from "../../components/common/StatusBadge";
import { ErrorAlert } from "../../components/admin/ErrorAlert";
import { CreateRequestModal, EditRequestModal } from "../../components/admin/AdminModals";
import { formatDate } from "../../utils/dateFormat";

export function AdminRequestsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { departments } = useDepartments();
  const { addToast } = useToast();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [departmentId, setDepartmentId] = useState(() => searchParams.get("departmentId") || "");
  const [order, setOrder] = useState("desc");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

  useEffect(() => {
    const deptParam = searchParams.get("departmentId") || "";
    setDepartmentId(deptParam);
    setPage(1);
  }, [searchParams]);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit: 10, sortBy: "createdAt", order };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (status) params.status = status;
      if (priority) params.priority = priority;
      if (departmentId) params.departmentId = departmentId;
      const res = await adminApi.getRequests(params);
      setRows(res.data?.requests || []);
      setPagination(res.data?.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, priority, departmentId, order]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleQuickStatusChange = async (requestId, nextStatus) => {
    try {
      await adminApi.updateRequest(requestId, { status: nextStatus });
      addToast(`Request ${requestId} marked ${nextStatus}.`);
      loadRequests();
    } catch (err) {
      addToast(err.message, "error");
      loadRequests();
    }
  };

  const columns = [
    {
      key: "requestId",
      label: "ID",
      render: r => (
        <div>
          <strong className="font-semibold text-[#173B57]">{r.requestId}</strong>
          <span className="block text-[11px] text-[#6C7C8C]">{formatDate(r.createdAt)}</span>
        </div>
      )
    },
    {
      key: "studentName",
      label: "Student",
      render: r => (
        <div>
          <strong className="font-semibold text-[#263746]">{r.studentName}</strong>
          <span className="block text-[11px] text-[#6C7C8C]">{r.studentId}</span>
        </div>
      )
    },
    {
      key: "title",
      label: "Problem",
      render: r => (
        <div>
          <strong className="font-medium text-[#263746]">{r.title}</strong>
          <span className="block text-[11px] text-[#6C7C8C]">{r.category}</span>
        </div>
      )
    },
    {
      key: "departmentId",
      label: "Department",
      render: r => r.department?.name || r.departmentId
    },
    {
      key: "priority",
      label: "Priority",
      render: r => <StatusBadge value={r.priority} />
    },
    {
      key: "status",
      label: "Status",
      render: r => <StatusBadge value={r.status} />
    },
    {
      key: "actions",
      label: "Update",
      render: r => (
        <div className="flex items-center gap-1.5">
          <select
            aria-label={`Update status for ${r.requestId}`}
            value={r.status}
            onChange={e => handleQuickStatusChange(r.requestId, e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>
          <button
            type="button"
            onClick={() => setSelectedRequest(r)}
            className="rounded-md border border-slate-200 bg-[#F5F7FA] px-2.5 py-1 text-[11px] font-semibold text-[#526375] hover:bg-[#EBF1F6] hover:text-[#173B57]"
          >
            Manage
          </button>
        </div>
      )
    }
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#173B57]">University Support Requests</h2>
          <p className="mt-0.5 text-xs text-[#6C7C8C]">
            Track, triage, and update student support requests across departments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="rounded-lg bg-[#287C78] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1F6360]"
        >
          + New Request
        </button>
      </div>

      <ErrorAlert message={error} onRetry={loadRequests} />

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <FilterBar
          searchValue={search}
          onSearchChange={val => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search by request ID, student ID, or name..."
        >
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
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={priority}
            onChange={e => {
              setPriority(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            <option value="">All Priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Normal">Normal</option>
          </select>

          <select
            aria-label="Filter by department"
            value={departmentId}
            onChange={e => {
              const next = e.target.value;
              setDepartmentId(next);
              if (next) setSearchParams({ departmentId: next });
              else setSearchParams({});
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
            aria-label="Sort by date"
            value={order}
            onChange={e => {
              setOrder(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            <option value="desc">Newest First</option>
            <option value="asc">Oldest First</option>
          </select>
        </FilterBar>

        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          emptyMessage="No support requests found."
          pagination={pagination}
          onPageChange={setPage}
          rowKey={r => r.requestId}
        />
      </div>

      <CreateRequestModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        departments={departments}
        onSuccess={loadRequests}
      />
      <EditRequestModal
        request={selectedRequest}
        onClose={() => setSelectedRequest(null)}
        departments={departments}
        onSuccess={loadRequests}
      />
    </section>
  );
}
