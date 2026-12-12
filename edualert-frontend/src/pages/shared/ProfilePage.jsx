import { useRole } from "../../context/RoleContext";
import { useStudentPortal } from "../../context/StudentContext";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { StatusBadge } from "../../components/common/StatusBadge";
import { ErrorAlert } from "../../components/admin/ErrorAlert";

function getInitials(name, fallback) {
  if (!name) return fallback;
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfilePage() {
  const { role, roleMeta } = useRole();
  const [storedTeacherName, setTeacherName] = useLocalStorage(
    "edualert_teacher_name",
    "Faculty Advisor"
  );
  const teacherName = /^dr\.?\s*teacher$/i.test(String(storedTeacherName || "").trim())
    ? "Faculty Advisor"
    : storedTeacherName;
  const {
    activeStudentId,
    setActiveStudentId,
    studentOptions,
    profile,
    loading,
    error,
    reload
  } = useStudentPortal();

  const student = profile?.student;
  const academic = profile?.academicDetails;
  const department = profile?.department;

  const displayName =
    role === "student" && student?.name
      ? student.name
      : role === "teacher"
      ? teacherName || roleMeta.userName
      : roleMeta.userName;
  const displayAvatar =
    role === "student" && student?.name
      ? getInitials(student.name, roleMeta.avatar)
      : role === "teacher" && teacherName
      ? getInitials(teacherName, roleMeta.avatar)
      : roleMeta.avatar;

  const rows =
    role === "university"
      ? [
          ["Admin ID", "ADMIN-01"],
          ["Scope", "University-Wide Student Support & Early Warning"],
          ["Academic Year", "2026–2027"],
          ["Institution", "EduAlert University"]
        ]
      : role === "teacher"
      ? [
          ["Display Name", teacherName || roleMeta.userName],
          ["Role", roleMeta.userRoleLabel],
          ["Access Mode", "No-Auth MVP Workspace"],
          ["Backend Profile", "Not available (no Teacher model/API)"]
        ]
      : student
      ? [
          ["Student ID", student.studentId],
          ["Email", student.email],
          ["Course", `${student.course} (Semester ${student.semester})`],
          ["Department", department?.name || student.departmentId || "—"],
          [
            "Attendance / Marks",
            `${student.attendancePercentage ?? "—"}% / ${student.marksPercentage ?? "—"}%`
          ],
          [
            "Cumulative GPA",
            typeof academic?.cgpa === "number" ? `${academic.cgpa.toFixed(2)} / 10.0` : "—"
          ],
          ["Risk Indicator", <StatusBadge key="risk" value={student.riskLevel} />],
          ["Institution", "EduAlert University"]
        ]
      : [
          ["Student ID", activeStudentId || roleMeta.studentId],
          ["Institution", "EduAlert University"]
        ];

  return (
    <div className="space-y-4">
      {role === "student" && <ErrorAlert message={error} onRetry={reload} />}

      <section className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto mb-3.5 flex h-20 w-20 items-center justify-center rounded-full bg-[#173B57] text-2xl font-bold text-white">
          {displayAvatar}
        </div>
        <h2 className="text-xl font-bold text-[#173B57]">
          {role === "student" && loading ? "Loading..." : displayName}
        </h2>
        <p className="mt-1 text-sm text-[#6C7C8C]">{roleMeta.userRoleLabel}</p>

        {role === "student" && studentOptions.length > 0 && (
          <div className="mx-auto mt-4 max-w-xs">
            <label
              htmlFor="profileStudentSwitch"
              className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#6C7C8C]"
            >
              Active Student (No-Auth MVP)
            </label>
            <select
              id="profileStudentSwitch"
              value={activeStudentId}
              onChange={e => setActiveStudentId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-[#F5F7FA] px-3 py-2 text-xs font-semibold text-[#263746] focus:border-[#287C78] focus:outline-none"
            >
              {studentOptions.map(s => (
                <option key={s.studentId} value={s.studentId}>
                  {s.name} ({s.studentId})
                </option>
              ))}
            </select>
          </div>
        )}

        {role === "teacher" && (
          <div className="mx-auto mt-4 max-w-xs">
            <label
              htmlFor="profileTeacherName"
              className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#6C7C8C]"
            >
              Faculty Display Name (No-Auth MVP)
            </label>
            <input
              id="profileTeacherName"
              type="text"
              maxLength={120}
              value={teacherName}
              onChange={e => setTeacherName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-[#F5F7FA] px-3 py-2 text-xs font-semibold text-[#263746] focus:border-[#287C78] focus:outline-none"
            />
          </div>
        )}

        <div className="mx-auto mt-6 max-w-md border-t border-slate-200 pt-3 text-left">
          {rows.map(([label, value]) => (
            <div
              key={label}
              className="flex items-center justify-between gap-4 border-b border-slate-200 py-2.5 text-sm last:border-b-0"
            >
              <strong className="text-[#173B57]">{label}</strong>
              <span className="text-[#526375]">{value}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
