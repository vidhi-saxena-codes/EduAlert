import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useStudentPortal } from "../../context/StudentContext";
import { useDepartments } from "../../hooks/useDepartments";
import { DataTable } from "../../components/common/DataTable";
import { FilterBar } from "../../components/common/FilterBar";
import { Modal } from "../../components/common/Modal";
import { StatusBadge } from "../../components/common/StatusBadge";
import { ErrorAlert } from "../../components/admin/ErrorAlert";
import { StudentContextBar } from "../../components/student/StudentContextBar";
import { formatDate, formatDateTime } from "../../utils/dateFormat";

export function StudentRequestsPage() {
  const navigate = useNavigate();
  const { profile, loading, error, reload } = useStudentPortal();
  const { departments } = useDepartments();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedRequest, setSelectedRequest] = useState(null);

  const deptNameMap = useMemo(() => {
    const map = new Map();
    departments.forEach(d => map.set(d.departmentId, d.name));
    return map;
  }, [departments]);

  const supportRequests = profile?.supportRequests || [];

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return supportRequests.filter(r => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.requestId?.toLowerCase().includes(q) ||
        r.title?.toLowerCase().includes(q) ||
        r.category?.toLowerCase().includes(q) ||
        r.departmentId?.toLowerCase().includes(q)
      );
    });
  }, [supportRequests, search, statusFilter]);

  const columns = [
    {
      key: "requestId",
      label: "Request ID",
      render: r => <strong className="font-semibold text-[#173B57]">{r.requestId}</strong>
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
      render: r => deptNameMap.get(r.departmentId) || r.departmentId
    },
    {
      key: "createdAt",
      label: "Submitted",
      render: r => formatDate(r.createdAt)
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
      label: "Details",
      render: r => (
        <button
          type="button"
          onClick={() => setSelectedRequest(r)}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#173B57] hover:bg-slate-50"
        >
          View
        </button>
      )
    }
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#173B57]">My Support Requests</h2>
          <p className="mt-0.5 text-xs text-[#6C7C8C]">
            Track the status and departmental responses for your submitted requests.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/student/report")}
          className="rounded-lg bg-[#173B57] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#102B40]"
        >
          + Report a Problem
        </button>
      </div>

      <StudentContextBar />

      <ErrorAlert message={error} onRetry={reload} />

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by ID, title, or category..."
        >
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>
        </FilterBar>

        <DataTable
          columns={columns}
          rows={filteredRequests}
          loading={loading}
          emptyMessage="You have not submitted any support requests yet."
          rowKey={r => r.requestId}
        />
      </div>

      <Modal
        open={Boolean(selectedRequest)}
        title={selectedRequest ? `Request ${selectedRequest.requestId}` : "Request Details"}
        onClose={() => setSelectedRequest(null)}
      >
        {selectedRequest && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3">
                <span className="block text-[11px] text-[#6C7C8C]">Department</span>
                <strong className="mt-0.5 block text-sm text-[#173B57]">
                  {deptNameMap.get(selectedRequest.departmentId) || selectedRequest.departmentId}
                </strong>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3">
                <span className="block text-[11px] text-[#6C7C8C]">Status &amp; Priority</span>
                <div className="mt-1 flex items-center gap-1.5">
                  <StatusBadge value={selectedRequest.status} />
                  <StatusBadge value={selectedRequest.priority} />
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3">
                <span className="block text-[11px] text-[#6C7C8C]">Assigned Staff</span>
                <strong className="mt-0.5 block text-sm text-[#173B57]">
                  {selectedRequest.assignedTo || "Pending Assignment"}
                </strong>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3">
                <span className="block text-[11px] text-[#6C7C8C]">Last Updated</span>
                <strong className="mt-0.5 block text-sm text-[#173B57]">
                  {formatDateTime(selectedRequest.updatedAt || selectedRequest.createdAt)}
                </strong>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-[#FAFBFD] p-3.5">
              <strong className="block text-sm text-[#173B57]">{selectedRequest.title}</strong>
              <p className="mt-1.5 leading-relaxed text-[#526375]">{selectedRequest.description}</p>
            </div>

            {selectedRequest.resolutionNote && (
              <div className="rounded-lg border border-[#ABEFC6] bg-[#ECFDF3] p-3.5">
                <strong className="block text-[#067647]">Resolution Note</strong>
                <p className="mt-1 text-[#263746]">{selectedRequest.resolutionNote}</p>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#173B57] hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
