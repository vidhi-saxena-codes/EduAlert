import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useStudentPortal } from "../../context/StudentContext";
import { useDepartments } from "../../hooks/useDepartments";
import { useToast } from "../../hooks/useToast";
import { adminApi } from "../../services/adminApi";
import { ErrorAlert } from "../../components/admin/ErrorAlert";

const CATEGORIES = [
  "Academic Issue",
  "Personal Support",
  "Emotional / Wellbeing Concern",
  "Facility Issue",
  "Administrative Issue",
  "Financial Issue",
  "Safety Concern",
  "Other"
];

const INPUT_CLS =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#263746] focus:border-[#287C78] focus:outline-none";
const LABEL_CLS = "block text-xs font-semibold text-[#263746] mb-1";

export function StudentReportPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { addToast } = useToast();
  const { activeStudentId, profile, error: studentError, reload } = useStudentPortal();
  const { departments, error: deptError, reload: reloadDepts } = useDepartments();

  const student = profile?.student;
  const preselectedDept = searchParams.get("departmentId") || "";

  const [form, setForm] = useState({
    departmentId: preselectedDept,
    category: "",
    title: "",
    description: "",
    priority: "Normal"
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (preselectedDept) {
      setForm(prev => ({ ...prev, departmentId: preselectedDept }));
    }
  }, [preselectedDept]);

  const handleSubmit = async e => {
    e.preventDefault();
    if (!student?.studentId) {
      addToast("Active student profile could not be loaded.", "error");
      return;
    }

    setSubmitting(true);
    try {
      await adminApi.createRequest({
        studentId: student.studentId,
        studentName: student.name,
        departmentId: form.departmentId,
        category: form.category,
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority
      });
      addToast("Your support request has been submitted.");
      await reload();
      navigate("/student/requests");
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-[#173B57]">Report a Problem</h2>
        <p className="mt-0.5 text-xs text-[#6C7C8C]">
          Share your concern directly with the appropriate university support department.
        </p>
      </div>

      <ErrorAlert message={studentError || deptError} onRetry={() => { reload(); reloadDepts(); }} />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rStuName" className={LABEL_CLS}>Student Name</label>
              <input
                id="rStuName"
                type="text"
                readOnly
                value={student?.name || "Loading..."}
                className={`${INPUT_CLS} bg-[#F5F7FA] text-[#6C7C8C]`}
              />
            </div>

            <div>
              <label htmlFor="rStuId" className={LABEL_CLS}>Student ID</label>
              <input
                id="rStuId"
                type="text"
                readOnly
                value={student?.studentId || activeStudentId}
                className={`${INPUT_CLS} bg-[#F5F7FA] text-[#6C7C8C]`}
              />
            </div>

            <div>
              <label htmlFor="rDept" className={LABEL_CLS}>Select Department</label>
              <select
                id="rDept"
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

            <div>
              <label htmlFor="rCategory" className={LABEL_CLS}>Problem Category</label>
              <select
                id="rCategory"
                required
                value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value })}
                className={INPUT_CLS}
              >
                <option value="">Select category</option>
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="rTitle" className={LABEL_CLS}>Problem Title</label>
              <input
                id="rTitle"
                type="text"
                required
                maxLength={200}
                placeholder="Enter a short title"
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                className={INPUT_CLS}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="rDesc" className={LABEL_CLS}>Describe Your Problem</label>
              <textarea
                id="rDesc"
                rows={5}
                required
                maxLength={2000}
                placeholder="Explain your concern..."
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                className={INPUT_CLS}
              />
            </div>

            <div>
              <label htmlFor="rPriority" className={LABEL_CLS}>Priority</label>
              <select
                id="rPriority"
                value={form.priority}
                onChange={e => setForm({ ...form, priority: e.target.value })}
                className={INPUT_CLS}
              >
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting || !student}
              className="rounded-lg bg-[#173B57] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#102B40] disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Support Request →"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
