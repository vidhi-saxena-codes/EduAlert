import { useState, useEffect } from "react";
import { Modal } from "../common/Modal";
import { StatusBadge } from "../common/StatusBadge";
import { EmptyState } from "../common/EmptyState";
import { adminApi } from "../../services/adminApi";
import { useToast } from "../../hooks/useToast";
import { formatDate, formatDateTime } from "../../utils/dateFormat";

const INPUT_CLS = "ea-input";
const LABEL_CLS = "ea-label";
const EMPTY_ARRAY = [];

function toLocalDateTimeInput(dateInput) {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  const pad = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function CreateStudentModal({ open, onClose, departments = EMPTY_ARRAY, onSuccess }) {
  const { addToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    studentId: "",
    name: "",
    email: "",
    course: "",
    semester: 1,
    departmentId: "",
    attendancePercentage: 85,
    marksPercentage: 75
  });

  useEffect(() => {
    if (open) {
      setForm({
        studentId: "",
        name: "",
        email: "",
        course: "",
        semester: 1,
        departmentId: departments[0]?.departmentId || "DEPT-ADV",
        attendancePercentage: 85,
        marksPercentage: 75
      });
    }
  }, [open]);

  useEffect(() => {
    if (open && departments.length > 0) {
      setForm(prev =>
        prev.departmentId && prev.departmentId !== "DEPT-ADV"
          ? prev
          : { ...prev, departmentId: prev.departmentId || departments[0].departmentId }
      );
    }
  }, [open, departments]);

  const handleSubmit = async e => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminApi.createStudent({
        studentId: form.studentId.trim(),
        name: form.name.trim(),
        email: form.email.trim(),
        course: form.course.trim(),
        semester: Number(form.semester),
        departmentId: form.departmentId,
        attendancePercentage: Number(form.attendancePercentage),
        marksPercentage: Number(form.marksPercentage)
      });
      addToast("Student created successfully.");
      onClose();
      onSuccess?.();
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} title="Add New Student" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="cStuId" className={LABEL_CLS}>Student ID</label>
            <input
              id="cStuId"
              required
              placeholder="e.g. STU2026015"
              value={form.studentId}
              onChange={e => setForm({ ...form, studentId: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label htmlFor="cStuName" className={LABEL_CLS}>Full Name</label>
            <input
              id="cStuName"
              required
              placeholder="e.g. Ananya Verma"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label htmlFor="cStuEmail" className={LABEL_CLS}>Email</label>
            <input
              id="cStuEmail"
              type="email"
              required
              placeholder="student@edualert.edu"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label htmlFor="cStuCourse" className={LABEL_CLS}>Course</label>
            <input
              id="cStuCourse"
              required
              placeholder="e.g. B.Tech CSE"
              value={form.course}
              onChange={e => setForm({ ...form, course: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label htmlFor="cStuSem" className={LABEL_CLS}>Semester (1–12)</label>
            <input
              id="cStuSem"
              type="number"
              min="1"
              max="12"
              required
              value={form.semester}
              onChange={e => setForm({ ...form, semester: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label htmlFor="cStuDept" className={LABEL_CLS}>Department</label>
            <select
              id="cStuDept"
              required
              value={form.departmentId}
              onChange={e => setForm({ ...form, departmentId: e.target.value })}
              className={INPUT_CLS}
            >
              {departments.length > 0 ? (
                departments.map(d => (
                  <option key={d.departmentId} value={d.departmentId}>
                    {d.name}
                  </option>
                ))
              ) : (
                <option value="DEPT-ADV">DEPT-ADV</option>
              )}
            </select>
          </div>
          <div>
            <label htmlFor="cStuAtt" className={LABEL_CLS}>Attendance (%)</label>
            <input
              id="cStuAtt"
              type="number"
              min="0"
              max="100"
              step="0.1"
              required
              value={form.attendancePercentage}
              onChange={e => setForm({ ...form, attendancePercentage: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label htmlFor="cStuMarks" className={LABEL_CLS}>Marks (%)</label>
            <input
              id="cStuMarks"
              type="number"
              min="0"
              max="100"
              step="0.1"
              required
              value={form.marksPercentage}
              onChange={e => setForm({ ...form, marksPercentage: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#173B57] hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#173B57] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102B40] disabled:opacity-50"
          >
            {submitting ? "Creating..." : "Create Student"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function EditStudentModal({ studentId, onClose, departments = EMPTY_ARRAY, onSuccess }) {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    name: "",
    course: "",
    semester: 1,
    departmentId: "",
    attendancePercentage: 100,
    marksPercentage: 0
  });

  useEffect(() => {
    if (!studentId) return;
    let active = true;
    setLoading(true);
    setError(null);
    adminApi
      .getStudentById(studentId)
      .then(res => {
        if (!active) return;
        const s = res.data.student;
        setForm({
          name: s.name || "",
          course: s.course || "",
          semester: s.semester ?? 1,
          departmentId: s.departmentId || departments[0]?.departmentId || "DEPT-ADV",
          attendancePercentage: s.attendancePercentage ?? 100,
          marksPercentage: s.marksPercentage ?? 0
        });
      })
      .catch(err => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [studentId]);

  const handleSubmit = async e => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminApi.updateStudent(studentId, {
        name: form.name.trim(),
        course: form.course.trim(),
        semester: Number(form.semester),
        departmentId: form.departmentId,
        attendancePercentage: Number(form.attendancePercentage),
        marksPercentage: Number(form.marksPercentage)
      });
      addToast(`Updated student ${studentId}.`);
      onClose();
      onSuccess?.();
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={Boolean(studentId)} title={`Update ${studentId || "Student"}`} onClose={onClose}>
      {loading ? (
        <div className="h-36 animate-pulse rounded-lg bg-slate-100" />
      ) : error ? (
        <EmptyState title="Failed to load student" description={error} />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="eStuName" className={LABEL_CLS}>Full Name</label>
              <input
                id="eStuName"
                required
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="eStuCourse" className={LABEL_CLS}>Course</label>
              <input
                id="eStuCourse"
                required
                value={form.course}
                onChange={e => setForm({ ...form, course: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="eStuSem" className={LABEL_CLS}>Semester (1–12)</label>
              <input
                id="eStuSem"
                type="number"
                min="1"
                max="12"
                required
                value={form.semester}
                onChange={e => setForm({ ...form, semester: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="eStuDept" className={LABEL_CLS}>Department</label>
              <select
                id="eStuDept"
                value={form.departmentId}
                onChange={e => setForm({ ...form, departmentId: e.target.value })}
                className={INPUT_CLS}
              >
                {departments.map(d => (
                  <option key={d.departmentId} value={d.departmentId}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="eStuAtt" className={LABEL_CLS}>Attendance (%)</label>
              <input
                id="eStuAtt"
                type="number"
                min="0"
                max="100"
                step="0.1"
                required
                value={form.attendancePercentage}
                onChange={e => setForm({ ...form, attendancePercentage: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="eStuMarks" className={LABEL_CLS}>Marks (%)</label>
              <input
                id="eStuMarks"
                type="number"
                min="0"
                max="100"
                step="0.1"
                required
                value={form.marksPercentage}
                onChange={e => setForm({ ...form, marksPercentage: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#173B57] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#173B57] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102B40] disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export function StudentProfileModal({ studentId, onClose }) {
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!studentId) return;
    let active = true;
    setLoading(true);
    setError(null);
    adminApi
      .getStudentById(studentId)
      .then(res => {
        if (active) setProfile(res.data);
      })
      .catch(err => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [studentId]);

  return (
    <Modal
      open={Boolean(studentId)}
      title={profile ? `${profile.student.name} (${profile.student.studentId})` : "Student Profile"}
      onClose={onClose}
    >
      {loading ? (
        <div className="h-44 animate-pulse rounded-lg bg-slate-100" />
      ) : error ? (
        <EmptyState title="Unable to load profile" description={error} />
      ) : profile ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3">
              <span className="block text-[11px] text-[#6C7C8C]">Course &amp; Semester</span>
              <strong className="mt-0.5 block text-sm text-[#173B57]">
                {profile.student.course} · Sem {profile.student.semester}
              </strong>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3">
              <span className="block text-[11px] text-[#6C7C8C]">Department</span>
              <strong className="mt-0.5 block text-sm text-[#173B57]">
                {profile.department?.name || profile.student.departmentId || "—"}
              </strong>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3">
              <span className="block text-[11px] text-[#6C7C8C]">Attendance / Marks</span>
              <strong className="mt-0.5 block text-sm text-[#173B57]">
                {profile.student.attendancePercentage ?? "—"}% / {profile.student.marksPercentage ?? "—"}%
              </strong>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3">
              <span className="block text-[11px] text-[#6C7C8C]">Risk Indicator</span>
              <div className="mt-1">
                <StatusBadge value={profile.student.riskLevel} />
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3">
              <span className="block text-[11px] text-[#6C7C8C]">Support Requests / Appointments</span>
              <strong className="mt-0.5 block text-sm text-[#173B57]">
                {profile.supportRequests?.length || 0} / {profile.appointments?.length || 0}
              </strong>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3">
              <span className="block text-[11px] text-[#6C7C8C]">Warnings / Interventions</span>
              <strong className="mt-0.5 block text-sm text-[#173B57]">
                {profile.earlyWarnings?.length || 0} / {profile.interventions?.length || 0}
              </strong>
            </div>
          </div>

          {profile.supportRequests?.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#526375]">
                Recent Support Requests
              </h4>
              <div className="space-y-2">
                {profile.supportRequests.slice(0, 3).map(req => (
                  <div
                    key={req.requestId}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  >
                    <div>
                      <strong className="text-[#173B57]">{req.title}</strong>
                      <span className="block text-[11px] text-[#6C7C8C]">
                        {req.requestId} · {formatDate(req.createdAt)}
                      </span>
                    </div>
                    <StatusBadge value={req.status} />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#173B57] hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

export function CreateRequestModal({ open, onClose, departments = EMPTY_ARRAY, onSuccess }) {
  const { addToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    studentId: "",
    departmentId: "",
    category: "",
    priority: "Normal",
    title: "",
    description: ""
  });

  useEffect(() => {
    if (open) {
      setForm({
        studentId: "",
        departmentId: departments[0]?.departmentId || "DEPT-ADV",
        category: "",
        priority: "Normal",
        title: "",
        description: ""
      });
    }
  }, [open]);

  useEffect(() => {
    if (open && departments.length > 0) {
      setForm(prev =>
        prev.departmentId && prev.departmentId !== "DEPT-ADV"
          ? prev
          : { ...prev, departmentId: prev.departmentId || departments[0].departmentId }
      );
    }
  }, [open, departments]);

  const handleSubmit = async e => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminApi.createRequest({
        studentId: form.studentId.trim(),
        departmentId: form.departmentId,
        category: form.category.trim(),
        priority: form.priority,
        title: form.title.trim(),
        description: form.description.trim()
      });
      addToast("Support request created.");
      onClose();
      onSuccess?.();
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} title="Log Support Request" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="cReqStuId" className={LABEL_CLS}>Student ID</label>
            <input
              id="cReqStuId"
              required
              placeholder="e.g. STU2026001"
              value={form.studentId}
              onChange={e => setForm({ ...form, studentId: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label htmlFor="cReqDept" className={LABEL_CLS}>Department</label>
            <select
              id="cReqDept"
              required
              value={form.departmentId}
              onChange={e => setForm({ ...form, departmentId: e.target.value })}
              className={INPUT_CLS}
            >
              {departments.map(d => (
                <option key={d.departmentId} value={d.departmentId}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cReqCat" className={LABEL_CLS}>Category</label>
            <input
              id="cReqCat"
              required
              placeholder="e.g. Academic Issue"
              value={form.category}
              onChange={e => setForm({ ...form, category: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label htmlFor="cReqPri" className={LABEL_CLS}>Priority</label>
            <select
              id="cReqPri"
              value={form.priority}
              onChange={e => setForm({ ...form, priority: e.target.value })}
              className={INPUT_CLS}
            >
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="cReqTitle" className={LABEL_CLS}>Title</label>
            <input
              id="cReqTitle"
              required
              placeholder="Brief summary of the request"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="cReqDesc" className={LABEL_CLS}>Description</label>
            <textarea
              id="cReqDesc"
              rows={3}
              required
              placeholder="Detailed description..."
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#173B57] hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#287C78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1F6360] disabled:opacity-50"
          >
            {submitting ? "Creating..." : "Create Request"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function EditRequestModal({ request, onClose, departments = EMPTY_ARRAY, onSuccess }) {
  const { addToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    status: "Pending",
    priority: "Normal",
    departmentId: "",
    assignedTo: "",
    resolutionNote: ""
  });

  useEffect(() => {
    if (request) {
      setForm({
        status: request.status || "Pending",
        priority: request.priority || "Normal",
        departmentId: request.departmentId || departments[0]?.departmentId || "",
        assignedTo: request.assignedTo || "",
        resolutionNote: request.resolutionNote || ""
      });
    }
  }, [request]);

  const handleSubmit = async e => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminApi.updateRequest(request.requestId, {
        status: form.status,
        priority: form.priority,
        departmentId: form.departmentId,
        assignedTo: form.assignedTo.trim() || null,
        resolutionNote: form.resolutionNote.trim()
      });
      addToast(`Request ${request.requestId} updated.`);
      onClose();
      onSuccess?.();
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={Boolean(request)} title={`Manage ${request?.requestId || "Request"}`} onClose={onClose}>
      {request && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3 text-xs">
            <strong className="text-[#173B57]">{request.title}</strong>
            <p className="mt-1 text-[#526375]">{request.description}</p>
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="eReqStatus" className={LABEL_CLS}>Status</label>
              <select
                id="eReqStatus"
                value={form.status}
                onChange={e => setForm({ ...form, status: e.target.value })}
                className={INPUT_CLS}
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>
            <div>
              <label htmlFor="eReqPri" className={LABEL_CLS}>Priority</label>
              <select
                id="eReqPri"
                value={form.priority}
                onChange={e => setForm({ ...form, priority: e.target.value })}
                className={INPUT_CLS}
              >
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label htmlFor="eReqDept" className={LABEL_CLS}>Department</label>
              <select
                id="eReqDept"
                value={form.departmentId}
                onChange={e => setForm({ ...form, departmentId: e.target.value })}
                className={INPUT_CLS}
              >
                {departments.map(d => (
                  <option key={d.departmentId} value={d.departmentId}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="eReqAssigned" className={LABEL_CLS}>Assigned To</label>
              <input
                id="eReqAssigned"
                placeholder="Staff / advisor name"
                value={form.assignedTo}
                onChange={e => setForm({ ...form, assignedTo: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="eReqNote" className={LABEL_CLS}>Resolution Note</label>
              <textarea
                id="eReqNote"
                rows={3}
                placeholder="Resolution details or admin remarks..."
                value={form.resolutionNote}
                onChange={e => setForm({ ...form, resolutionNote: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#173B57] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#173B57] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102B40] disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Update"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export function ScheduleAppointmentModal({ appointment, onClose, onSuccess }) {
  const { addToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    status: "Pending",
    counsellorName: "",
    scheduledAt: "",
    adminNote: ""
  });

  useEffect(() => {
    if (appointment) {
      setForm({
        status: appointment.status || "Pending",
        counsellorName: appointment.counsellorName || "",
        scheduledAt: toLocalDateTimeInput(appointment.scheduledAt),
        adminNote: appointment.adminNote || ""
      });
    }
  }, [appointment]);

  const handleSubmit = async e => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminApi.updateAppointment(appointment.appointmentId, {
        status: form.status,
        counsellorName: form.counsellorName.trim() || null,
        scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : null,
        adminNote: form.adminNote.trim()
      });
      addToast(`Appointment ${appointment.appointmentId} updated.`);
      onClose();
      onSuccess?.();
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(appointment)}
      title={`Schedule ${appointment?.appointmentId || "Appointment"}`}
      onClose={onClose}
    >
      {appointment && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="sApptStatus" className={LABEL_CLS}>Status</label>
              <select
                id="sApptStatus"
                value={form.status}
                onChange={e => setForm({ ...form, status: e.target.value })}
                className={INPUT_CLS}
              >
                {["Pending", "Approved", "Completed", "Rejected", "Cancelled"].map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sApptCounsellor" className={LABEL_CLS}>Counsellor Name</label>
              <input
                id="sApptCounsellor"
                placeholder="Optional — leave blank if unassigned"
                value={form.counsellorName}
                onChange={e => setForm({ ...form, counsellorName: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="sApptDate" className={LABEL_CLS}>Scheduled Date &amp; Time</label>
              <input
                id="sApptDate"
                type="datetime-local"
                value={form.scheduledAt}
                onChange={e => setForm({ ...form, scheduledAt: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="sApptNote" className={LABEL_CLS}>Admin Note</label>
              <textarea
                id="sApptNote"
                rows={3}
                placeholder="Room number or instructions..."
                value={form.adminNote}
                onChange={e => setForm({ ...form, adminNote: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#173B57] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#173B57] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102B40] disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Schedule"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export function WarningInterventionsModal({ warningId, onClose, onSuccess }) {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [interventions, setInterventions] = useState([]);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    actionTaken: "",
    assignedTo: "",
    followUpDate: "",
    notes: ""
  });

  useEffect(() => {
    if (!warningId) return;
    let active = true;
    setLoading(true);
    setError(null);
    setForm({ actionTaken: "", assignedTo: "", followUpDate: "", notes: "" });
    adminApi
      .getWarningInterventions(warningId)
      .then(res => {
        if (active) setInterventions(res.data?.interventions || []);
      })
      .catch(err => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [warningId]);

  const handleSubmit = async e => {
    e.preventDefault();
    setSubmitting(true);
    const payload = { actionTaken: form.actionTaken.trim() };
    if (form.assignedTo.trim()) payload.assignedTo = form.assignedTo.trim();
    if (form.followUpDate) payload.followUpDate = form.followUpDate;
    if (form.notes.trim()) payload.notes = form.notes.trim();

    try {
      await adminApi.createWarningIntervention(warningId, payload);
      addToast(`Intervention logged for ${warningId}.`);
      onClose();
      onSuccess?.();
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={Boolean(warningId)} title={`Interventions · ${warningId || ""}`} onClose={onClose}>
      {loading ? (
        <div className="h-36 animate-pulse rounded-lg bg-slate-100" />
      ) : error ? (
        <EmptyState title="Unable to load interventions" description={error} />
      ) : (
        <div className="space-y-4">
          {interventions.length === 0 ? (
            <EmptyState
              title="No interventions logged yet"
              description={`Log the first support action for warning ${warningId}.`}
            />
          ) : (
            <div className="space-y-2">
              {interventions.map(item => (
                <div
                  key={item.interventionId}
                  className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-[#FAFBFD] p-3 text-xs"
                >
                  <div>
                    <strong className="text-[#173B57]">{item.actionTaken}</strong>
                    <p className="mt-0.5 text-[#526375]">
                      Assigned: {item.assignedTo}
                      {item.notes ? ` · ${item.notes}` : ""}
                    </p>
                    {item.followUpDate && (
                      <span className="mt-0.5 block text-[11px] text-[#6C7C8C]">
                        Follow-up: {formatDate(item.followUpDate)}
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 text-[11px] text-[#6C7C8C]">
                    {formatDateTime(item.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5 border-t border-slate-200 pt-4">
            <div>
              <label htmlFor="wIntAction" className={LABEL_CLS}>Action Taken</label>
              <input
                id="wIntAction"
                required
                maxLength={500}
                placeholder="e.g. Scheduled 1-on-1 faculty advising"
                value={form.actionTaken}
                onChange={e => setForm({ ...form, actionTaken: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="wIntAssigned" className={LABEL_CLS}>Assigned To (Optional)</label>
                <input
                  id="wIntAssigned"
                  maxLength={120}
                  placeholder="e.g. Dr. Kapoor"
                  value={form.assignedTo}
                  onChange={e => setForm({ ...form, assignedTo: e.target.value })}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label htmlFor="wIntFollowUp" className={LABEL_CLS}>Follow-up Date (Optional)</label>
                <input
                  id="wIntFollowUp"
                  type="date"
                  value={form.followUpDate}
                  onChange={e => setForm({ ...form, followUpDate: e.target.value })}
                  className={INPUT_CLS}
                />
              </div>
            </div>
            <div>
              <label htmlFor="wIntNotes" className={LABEL_CLS}>Notes (Optional)</label>
              <textarea
                id="wIntNotes"
                rows={2}
                maxLength={2000}
                placeholder="Additional intervention notes..."
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#173B57] hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#287C78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1F6360] disabled:opacity-50"
              >
                {submitting ? "Logging..." : "Log Intervention"}
              </button>
            </div>
          </form>
        </div>
      )}
    </Modal>
  );
}

export function CreateNotificationModal({ open, onClose, onSuccess }) {
  const { addToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: "",
    targetRole: "All",
    message: ""
  });

  useEffect(() => {
    if (open) setForm({ title: "", targetRole: "All", message: "" });
  }, [open]);

  const handleSubmit = async e => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminApi.createNotification({
        title: form.title.trim(),
        targetRole: form.targetRole,
        message: form.message.trim()
      });
      addToast("Notification published.");
      onClose();
      onSuccess?.();
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} title="Post University Notification" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="cNotifTitle" className={LABEL_CLS}>Title</label>
          <input
            id="cNotifTitle"
            required
            maxLength={200}
            placeholder="Announcement headline"
            value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label htmlFor="cNotifRole" className={LABEL_CLS}>Target Audience</label>
          <select
            id="cNotifRole"
            value={form.targetRole}
            onChange={e => setForm({ ...form, targetRole: e.target.value })}
            className={INPUT_CLS}
          >
            {["All", "Student", "University Admin", "Department", "Teacher"].map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="cNotifMsg" className={LABEL_CLS}>Message</label>
          <textarea
            id="cNotifMsg"
            rows={4}
            required
            maxLength={2000}
            placeholder="Announcement message..."
            value={form.message}
            onChange={e => setForm({ ...form, message: e.target.value })}
            className={INPUT_CLS}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#173B57] hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#173B57] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102B40] disabled:opacity-50"
          >
            {submitting ? "Publishing..." : "Publish Notification"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function CreateReferralModal({ open, onClose, departments = EMPTY_ARRAY, onSuccess }) {
  const { addToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    studentId: "",
    teacherName: "",
    departmentId: "",
    status: "Pending",
    reason: ""
  });

  useEffect(() => {
    if (open) {
      setForm({
        studentId: "",
        teacherName: "",
        departmentId: departments[0]?.departmentId || "DEPT-ADV",
        status: "Pending",
        reason: ""
      });
    }
  }, [open]);

  useEffect(() => {
    if (open && departments.length > 0) {
      setForm(prev =>
        prev.departmentId && prev.departmentId !== "DEPT-ADV"
          ? prev
          : { ...prev, departmentId: prev.departmentId || departments[0].departmentId }
      );
    }
  }, [open, departments]);

  const handleSubmit = async e => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminApi.createReferral({
        studentId: form.studentId.trim(),
        teacherName: form.teacherName.trim(),
        departmentId: form.departmentId,
        status: form.status,
        reason: form.reason.trim()
      });
      addToast("Teacher referral created.");
      onClose();
      onSuccess?.();
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} title="Log Teacher Referral" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="cRefStuId" className={LABEL_CLS}>Student ID</label>
            <input
              id="cRefStuId"
              required
              placeholder="e.g. STU2026001"
              value={form.studentId}
              onChange={e => setForm({ ...form, studentId: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label htmlFor="cRefTeacher" className={LABEL_CLS}>Referring Teacher</label>
            <input
              id="cRefTeacher"
              required
              maxLength={120}
              placeholder="e.g. Prof. Meera Nair"
              value={form.teacherName}
              onChange={e => setForm({ ...form, teacherName: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label htmlFor="cRefDept" className={LABEL_CLS}>Support Department</label>
            <select
              id="cRefDept"
              required
              value={form.departmentId}
              onChange={e => setForm({ ...form, departmentId: e.target.value })}
              className={INPUT_CLS}
            >
              {departments.length > 0 ? (
                departments.map(d => (
                  <option key={d.departmentId} value={d.departmentId}>
                    {d.name}
                  </option>
                ))
              ) : (
                <option value="DEPT-ADV">DEPT-ADV</option>
              )}
            </select>
          </div>
          <div>
            <label htmlFor="cRefStatus" className={LABEL_CLS}>Initial Status</label>
            <select
              id="cRefStatus"
              value={form.status}
              onChange={e => setForm({ ...form, status: e.target.value })}
              className={INPUT_CLS}
            >
              {["Pending", "Under Review", "Resolved", "Dismissed"].map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="cRefReason" className={LABEL_CLS}>Reason for Referral</label>
            <textarea
              id="cRefReason"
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
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#173B57] hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#287C78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1F6360] disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Create Referral"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ReferralDetailModal({ referralId, onClose }) {
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!referralId) return;
    let active = true;
    setLoading(true);
    setError(null);
    adminApi
      .getReferralById(referralId)
      .then(res => {
        if (active) setDetail(res.data);
      })
      .catch(err => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [referralId]);

  const referral = detail?.referral;
  const student = detail?.student;
  const department = detail?.department;

  return (
    <Modal
      open={Boolean(referralId)}
      title={referral ? `Referral ${referral.referralId}` : "Referral Details"}
      onClose={onClose}
    >
      {loading ? (
        <div className="h-44 animate-pulse rounded-lg bg-slate-100" />
      ) : error ? (
        <EmptyState title="Unable to load referral details" description={error} />
      ) : referral ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3">
              <span className="block text-[11px] text-[#6C7C8C]">Student</span>
              <strong className="mt-0.5 block text-sm text-[#173B57]">
                {student?.name || referral.studentName} ({referral.studentId})
              </strong>
              {student && (
                <span className="mt-0.5 block text-[11px] text-[#6C7C8C]">
                  {student.course} · Sem {student.semester}
                </span>
              )}
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3">
              <span className="block text-[11px] text-[#6C7C8C]">Referring Teacher</span>
              <strong className="mt-0.5 block text-sm text-[#173B57]">
                {referral.teacherName}
              </strong>
              <span className="mt-0.5 block text-[11px] text-[#6C7C8C]">
                Submitted {formatDateTime(referral.createdAt)}
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3">
              <span className="block text-[11px] text-[#6C7C8C]">Assigned Department</span>
              <strong className="mt-0.5 block text-sm text-[#173B57]">
                {department?.name || referral.departmentId}
              </strong>
              <span className="mt-0.5 block text-[11px] text-[#6C7C8C]">
                {referral.departmentId}
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3">
              <span className="block text-[11px] text-[#6C7C8C]">Status</span>
              <div className="mt-1">
                <StatusBadge value={referral.status} />
              </div>
              {student && (
                <span className="mt-1 block text-[11px] text-[#6C7C8C]">
                  Attendance: {student.attendancePercentage ?? "—"}% · Marks: {student.marksPercentage ?? "—"}%
                </span>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-[#FAFBFD] p-3.5 text-xs">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#526375]">
              Referral Reason
            </span>
            <p className="mt-1.5 leading-relaxed text-[#263746]">{referral.reason}</p>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#173B57] hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

export function EditReferralModal({ referral, onClose, departments = EMPTY_ARRAY, onSuccess }) {
  const { addToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    status: "Pending",
    departmentId: ""
  });

  useEffect(() => {
    if (referral) {
      setForm({
        status: referral.status || "Pending",
        departmentId: referral.departmentId || departments[0]?.departmentId || ""
      });
    }
  }, [referral]);

  const handleSubmit = async e => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminApi.updateReferral(referral.referralId, {
        status: form.status,
        departmentId: form.departmentId
      });
      addToast(`Referral ${referral.referralId} updated.`);
      onClose();
      onSuccess?.();
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(referral)}
      title={`Update Referral · ${referral?.referralId || ""}`}
      onClose={onClose}
    >
      {referral && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3 text-xs">
            <strong className="text-[#173B57]">
              {referral.studentName} ({referral.studentId})
            </strong>
            <span className="block text-[11px] text-[#6C7C8C]">
              Referred by {referral.teacherName}
            </span>
            <p className="mt-1.5 text-[#526375]">{referral.reason}</p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="eRefStatus" className={LABEL_CLS}>Status</label>
              <select
                id="eRefStatus"
                value={form.status}
                onChange={e => setForm({ ...form, status: e.target.value })}
                className={INPUT_CLS}
              >
                {["Pending", "Under Review", "Resolved", "Dismissed"].map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="eRefDept" className={LABEL_CLS}>Department</label>
              <select
                id="eRefDept"
                value={form.departmentId}
                onChange={e => setForm({ ...form, departmentId: e.target.value })}
                className={INPUT_CLS}
              >
                {departments.map(d => (
                  <option key={d.departmentId} value={d.departmentId}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#173B57] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#173B57] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102B40] disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Update"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
