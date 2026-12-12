import { useState } from "react";
import { Calendar, CheckCircle2, Clock } from "lucide-react";
import { useStudentPortal } from "../../context/StudentContext";
import { useToast } from "../../hooks/useToast";
import { adminApi } from "../../services/adminApi";
import { StatCard } from "../../components/common/StatCard";
import { DataTable } from "../../components/common/DataTable";
import { StatusBadge } from "../../components/common/StatusBadge";
import { ErrorAlert } from "../../components/admin/ErrorAlert";
import { StudentContextBar } from "../../components/student/StudentContextBar";
import { formatCounsellorName } from "../../utils/counsellorDisplay";
import { formatDate, formatDateTime } from "../../utils/dateFormat";

const REASONS = [
  "Stress or Anxiety",
  "Academic Pressure",
  "Personal Concern",
  "Emotional Wellbeing",
  "Other"
];

const INPUT_CLS =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#263746] focus:border-[#287C78] focus:outline-none";
const LABEL_CLS = "block text-xs font-semibold text-[#263746] mb-1";

export function StudentAppointmentsPage() {
  const { addToast } = useToast();
  const { profile, loading, error, reload } = useStudentPortal();

  const student = profile?.student;
  const appointments = profile?.appointments || [];
  const pendingCount = appointments.filter(a => a.status === "Pending").length;
  const scheduledCount = appointments.filter(
    a => a.status === "Approved" || a.status === "Completed"
  ).length;

  const [form, setForm] = useState({
    reason: "",
    preferredDate: "",
    note: ""
  });
  const [submitting, setSubmitting] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);

  const handleSubmit = async e => {
    e.preventDefault();
    if (!student?.studentId) {
      addToast("Active student profile could not be loaded.", "error");
      return;
    }
    if (form.preferredDate < todayStr) {
      addToast("Please select today or a future date.", "error");
      return;
    }

    setSubmitting(true);
    try {
      await adminApi.createAppointment({
        studentId: student.studentId,
        studentName: student.name,
        reason: form.reason,
        preferredDate: form.preferredDate,
        note: form.note.trim()
      });
      addToast("Your counselling appointment request has been submitted.");
      setForm({ reason: "", preferredDate: "", note: "" });
      await reload();
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: "appointmentId",
      label: "Appointment ID",
      render: a => <strong className="font-semibold text-[#173B57]">{a.appointmentId}</strong>
    },
    { key: "reason", label: "Reason" },
    {
      key: "preferredDate",
      label: "Preferred Date",
      render: a => formatDate(a.preferredDate)
    },
    {
      key: "scheduledAt",
      label: "Scheduled Session",
      render: a => (
        <div>
          <strong className="font-medium text-[#263746]">
            {formatCounsellorName(a.counsellorName, a.status)}
          </strong>
          <span className="block text-[11px] text-[#6C7C8C]">
            {a.scheduledAt ? formatDateTime(a.scheduledAt) : "Not scheduled yet"}
          </span>
        </div>
      )
    },
    {
      key: "status",
      label: "Status",
      render: a => <StatusBadge value={a.status} />
    }
  ];

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-[#173B57]">Counselling Appointments</h2>
        <p className="mt-0.5 text-xs text-[#6C7C8C]">
          Request a confidential counselling session and track your appointment schedule.
        </p>
      </div>

      <StudentContextBar />

      <ErrorAlert message={error} onRetry={reload} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Requests"
          value={error ? "—" : appointments.length}
          meta="Submitted counselling requests"
          icon={Calendar}
          tone="navy"
          loading={loading}
        />
        <StatCard
          label="Pending Review"
          value={error ? "—" : pendingCount}
          meta="Awaiting counsellor scheduling"
          icon={Clock}
          tone="warn"
          loading={loading}
        />
        <StatCard
          label="Approved / Completed"
          value={error ? "—" : scheduledCount}
          meta="Confirmed or completed sessions"
          icon={CheckCircle2}
          tone="teal"
          loading={loading}
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="mb-4 text-[15px] font-bold text-[#173B57]">Request an Appointment</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="aReason" className={LABEL_CLS}>Reason for Appointment</label>
              <select
                id="aReason"
                required
                value={form.reason}
                onChange={e => setForm({ ...form, reason: e.target.value })}
                className={INPUT_CLS}
              >
                <option value="">Choose a reason</option>
                {REASONS.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="aDate" className={LABEL_CLS}>Preferred Date</label>
              <input
                id="aDate"
                type="date"
                required
                min={todayStr}
                value={form.preferredDate}
                onChange={e => setForm({ ...form, preferredDate: e.target.value })}
                className={INPUT_CLS}
              />
            </div>

            <div className="sm:col-span-2 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3.5 py-2.5 text-xs text-[#263746]">
              <span className="font-semibold text-[#173B57]">Counsellor Assignment:</span>{" "}
              <span>Counselling Team (To be assigned after appointment review)</span>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="aNote" className={LABEL_CLS}>Additional Note (Optional)</label>
              <textarea
                id="aNote"
                rows={3}
                maxLength={1000}
                placeholder="Add a note if you wish."
                value={form.note}
                onChange={e => setForm({ ...form, note: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !student}
            className="rounded-lg bg-[#287C78] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1F6360] disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Request Counselling Appointment →"}
          </button>
        </form>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-[15px] font-bold text-[#173B57]">My Appointment History</h3>
        <DataTable
          columns={columns}
          rows={appointments}
          loading={loading}
          emptyMessage="No appointment requests yet."
          rowKey={a => a.appointmentId}
        />
      </div>
    </section>
  );
}
