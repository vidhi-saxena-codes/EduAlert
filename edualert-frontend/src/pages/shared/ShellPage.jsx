import { useOutletContext } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { useRole } from "../../context/RoleContext";
import { StatusBadge } from "../../components/common/StatusBadge";
import { EmptyState } from "../../components/common/EmptyState";

export function ShellPage({ title, description, endpointHint }) {
  const { role, roleMeta } = useRole();
  const outletContext = useOutletContext() || {};
  const apiHealth = outletContext.apiHealth;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 border-l-4 border-l-[#173B57] bg-white px-5 py-4 shadow-xs">
        <div>
          <span className="text-[10px] font-bold tracking-wider text-[#287C78]">
            {roleMeta.userRoleLabel.toUpperCase()} WORKSPACE
          </span>
          <h2 className="mt-0.5 text-lg font-bold text-[#173B57]">{title}</h2>
          <p className="mt-0.5 text-xs text-[#6C7C8C]">{description}</p>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge value={role === "university" ? (apiHealth?.online ? "Approved" : "Pending") : "Active"} />
          {role === "university" && apiHealth?.refresh && (
            <button
              type="button"
              onClick={apiHealth.refresh}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#173B57] hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Check API
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <EmptyState
          title={`${title} — Shell Ready`}
          description={
            endpointHint
              ? `Phase 1 navigation shell is active. Ready to wire live data from ${endpointHint} in the next migration phase.`
              : "Phase 1 navigation shell is active. Ready for page migration in the next phase."
          }
        />
      </div>
    </section>
  );
}
