import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDepartments } from "../../hooks/useDepartments";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorAlert } from "../../components/admin/ErrorAlert";

export function AdminDepartmentsPage() {
  const navigate = useNavigate();
  const [sortOption, setSortOption] = useState("name:asc");
  const [sortBy, order] = sortOption.split(":");
  const { departments, loading, error, reload } = useDepartments(sortBy, order);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#173B57]">University Support Departments</h2>
          <p className="mt-0.5 text-xs text-[#6C7C8C]">
            Explore all 12 university support units and their live request workload.
          </p>
        </div>

        <select
          aria-label="Sort departments"
          value={sortOption}
          onChange={e => setSortOption(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#263746] focus:border-[#287C78] focus:outline-none"
        >
          <option value="name:asc">Name (A–Z)</option>
          <option value="totalRequests:desc">Highest Request Volume</option>
          <option value="pendingRequests:desc">Most Pending</option>
          <option value="resolvedRequests:desc">Most Resolved</option>
        </select>
      </div>

      <ErrorAlert message={error} onRetry={reload} />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, idx) => (
            <div key={idx} className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : departments.length === 0 ? (
        <EmptyState
          title="No departments found"
          description="Run the department seeder in the backend to initialize the 12 university departments."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {departments.map(dept => {
            const rate =
              dept.totalRequests > 0
                ? Math.round((dept.resolvedRequests / dept.totalRequests) * 100)
                : 0;

            return (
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
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#526375]">
                    <span>
                      <strong className="text-[#173B57]">{dept.totalRequests}</strong> Total
                    </span>
                    <span>·</span>
                    <span>
                      <strong className="text-[#B54708]">{dept.pendingRequests}</strong> Pending
                    </span>
                    <span>·</span>
                    <span>
                      <strong className="text-[#067647]">{dept.resolvedRequests}</strong> Resolved
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="flex flex-1 items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-[#287C78]"
                          style={{ width: `${rate}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-[#6C7C8C]">{rate}%</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/admin/requests?departmentId=${encodeURIComponent(dept.departmentId)}`
                        )
                      }
                      className="rounded-md border border-slate-200 bg-[#F5F7FA] px-2.5 py-1 text-[11px] font-semibold text-[#173B57] hover:bg-[#EBF1F6]"
                    >
                      View Requests
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
