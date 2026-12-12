import { useNavigate } from "react-router-dom";
import { useDepartments } from "../../hooks/useDepartments";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorAlert } from "../../components/admin/ErrorAlert";

export function TeacherDepartmentsPage() {
  const navigate = useNavigate();
  const { departments, loading, error, reload } = useDepartments("name", "asc");

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-[#173B57]">University Support Departments</h2>
        <p className="mt-0.5 text-xs text-[#6C7C8C]">
          Explore the 12 university departments where you can refer students for support.
        </p>
      </div>

      <ErrorAlert message={error} onRetry={reload} />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, idx) => (
            <div key={idx} className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : departments.length === 0 ? (
        <EmptyState
          title="No departments available"
          description="Support departments will appear once configured in the backend."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {departments.map(dept => (
            <div
              key={dept.departmentId}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300 hover:shadow-sm"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-xl" aria-hidden="true">
                    {dept.icon || "🏢"}
                  </span>
                  <span className="rounded-full bg-[#F5F7FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#526375]">
                    {dept.departmentId}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[#173B57]">{dept.name}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6C7C8C]">
                  {dept.description}
                </p>
              </div>

              <div className="mt-4 border-t border-slate-200 pt-3">
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/teacher/referrals?departmentId=${encodeURIComponent(dept.departmentId)}`
                    )
                  }
                  className="rounded-md border border-slate-200 bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#173B57] hover:bg-[#EBF1F6]"
                >
                  Refer to Department →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
