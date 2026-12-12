import { ChevronDown, GraduationCap } from "lucide-react";
import { useStudentPortal } from "../../context/StudentContext";
import { StatusBadge } from "../common/StatusBadge";

export function StudentContextBar() {
  const { activeStudentId, setActiveStudentId, studentOptions, profile } =
    useStudentPortal();

  if (!studentOptions.length && !profile?.student) return null;

  const student = profile?.student;
  const department = profile?.department;

  return (
    <div className="ea-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E9F2F1] text-[#287C78]"
          aria-hidden="true"
        >
          <GraduationCap className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="truncate text-xs font-semibold text-[#173B57]">
              {student ? student.name : activeStudentId}
            </strong>
            {student && <StatusBadge value={student.riskLevel} />}
          </div>
          <p className="truncate text-[11px] text-[#718096]">
            {student
              ? `${student.studentId} · ${student.course} · Sem ${student.semester}${
                  department?.name ? ` · ${department.name}` : ""
                }`
              : "Loading student context..."}
          </p>
        </div>
      </div>

      {studentOptions.length > 0 && (
        <div className="relative min-w-[230px]">
          <select
            aria-label="Switch active student"
            value={activeStudentId}
            onChange={e => setActiveStudentId(e.target.value)}
            className="w-full appearance-none rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] py-1.5 pr-8 pl-3 text-xs font-semibold text-[#263746] hover:border-[#CBD5E1] focus:border-[#287C78] focus:outline-none"
          >
            {studentOptions.map(s => (
              <option key={s.studentId} value={s.studentId}>
                {s.name} ({s.studentId})
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#718096]"
            aria-hidden="true"
          />
        </div>
      )}
    </div>
  );
}
