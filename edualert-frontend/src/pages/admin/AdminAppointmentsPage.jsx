import { useState, useEffect, useCallback } from "react";
import { adminApi } from "../../services/adminApi";
import { useDebounce } from "../../hooks/useDebounce";
import { useToast } from "../../hooks/useToast";
import { DataTable } from "../../components/common/DataTable";
import { FilterBar } from "../../components/common/FilterBar";
import { StatusBadge } from "../../components/common/StatusBadge";
import { ErrorAlert } from "../../components/admin/ErrorAlert";
import { ScheduleAppointmentModal } from "../../components/admin/AdminModals";
import { formatCounsellorName } from "../../utils/counsellorDisplay";
import { formatDate, formatDateTime } from "../../utils/dateFormat";

export function AdminAppointmentsPage() {
  const { addToast } = useToast();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const [sortBy, setSortBy] = useState("createdAt:desc");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedAppt, setSelectedAppt] = useState(null);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [sortField, order] = sortBy.split(":");
    try {
      const params = { page, limit: 10, sortBy: sortField, order };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (status) params.status = status;
      if (date) params.date = date;
      const res = await adminApi.getAppointments(params);
      setRows(res.data?.appointments || []);
      setPagination(res.data?.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, date, sortBy]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const handleQuickStatus = async (appointmentId, nextStatus) => {
    try {
      await adminApi.updateAppointment(appointmentId, { status: nextStatus });
      addToast(`Appointment ${appointmentId} updated to ${nextStatus}.`);
      loadAppointments();
    } catch (err) {
      addToast(err.message, "error");
      loadAppointments();
    }
  };

  const columns = [
    {
      key: "appointmentId",
      label: "Appointment ID",
      render: a => <strong className="font-semibold text-[#173B57]">{a.appointmentId}</strong>
    },
    {
      key: "studentName",
      label: "Student",
      render: a => (
        <div>
          <strong className="font-semibold text-[#263746]">{a.studentName}</strong>
          <span className="block text-[11px] text-[#6C7C8C]">{a.studentId}</span>
        </div>
      )
    },
    { key: "reason", label: "Reason" },
    {
      key: "preferredDate",
      label: "Preferred Date",
      render: a => formatDate(a.preferredDate)
    },
    {
      key: "counsellorName",
      label: "Counsellor / Schedule",
      render: a => (
        <div>
          <strong className="font-medium text-[#263746]">
            {formatCounsellorName(a.counsellorName, a.status)}
          </strong>
          <span className="block text-[11px] text-[#6C7C8C]">
            {a.scheduledAt ? formatDateTime(a.scheduledAt) : "Not scheduled"}
          </span>
        </div>
      )
    },
    {
      key: "status",
      label: "Status",
      render: a => <StatusBadge value={a.status} />
    },
    {
      key: "actions",
      label: "Update",
      render: a => (
        <div className="flex items-center gap-1.5">
          <select
            aria-label={`Update status for ${a.appointmentId}`}
            value={a.status}
            onChange={e => handleQuickStatus(a.appointmentId, e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            {["Pending", "Approved", "Completed", "Rejected", "Cancelled"].map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setSelectedAppt(a)}
            className="rounded-md border border-slate-200 bg-[#F5F7FA] px-2.5 py-1 text-[11px] font-semibold text-[#526375] hover:bg-[#EBF1F6] hover:text-[#173B57]"
          >
            Schedule
          </button>
        </div>
      )
    }
  ];

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-[#173B57]">Counselling Appointment Management</h2>
        <p className="mt-0.5 text-xs text-[#6C7C8C]">
          Review counselling appointment requests, schedule sessions, and update status.
        </p>
      </div>

      <ErrorAlert message={error} onRetry={loadAppointments} />

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <FilterBar
          searchValue={search}
          onSearchChange={val => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search by appointment ID, student ID, or name..."
        >
          <select
            aria-label="Filter by appointment status"
            value={status}
            onChange={e => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Completed">Completed</option>
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <input
            type="date"
            aria-label="Filter by date"
            value={date}
            onChange={e => {
              setDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263746] focus:border-[#287C78] focus:outline-none"
          />

          <select
            aria-label="Sort appointments"
            value={sortBy}
            onChange={e => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263746] focus:border-[#287C78] focus:outline-none"
          >
            <option value="createdAt:desc">Newest Created</option>
            <option value="preferredDate:asc">Earliest Preferred Date</option>
            <option value="preferredDate:desc">Latest Preferred Date</option>
          </select>
        </FilterBar>

        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          emptyMessage="No appointments found."
          pagination={pagination}
          onPageChange={setPage}
          rowKey={a => a.appointmentId}
        />
      </div>

      <ScheduleAppointmentModal
        appointment={selectedAppt}
        onClose={() => setSelectedAppt(null)}
        onSuccess={loadAppointments}
      />
    </section>
  );
}
