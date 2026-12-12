import { NavLink, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  CalendarCheck,
  ChevronDown,
  ChevronLeft,
  ClipboardCheck,
  FileText,
  Inbox,
  Layers,
  LayoutDashboard,
  PlusCircle,
  User,
  Users,
  X
} from "lucide-react";
import { ROLE_CONFIG, ROLE_NAVIGATION } from "../../constants/navigation";
import { useRole } from "../../context/RoleContext";

const ICON_MAP = {
  LayoutDashboard,
  BookOpen,
  PlusCircle,
  FileText,
  Calendar,
  Users,
  AlertTriangle,
  Inbox,
  CalendarCheck,
  BarChart3,
  ClipboardCheck,
  Building2,
  Bell,
  User
};

export function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
  apiHealthLabel
}) {
  const { role, roleMeta, switchRole } = useRole();
  const navigate = useNavigate();
  const sections = ROLE_NAVIGATION[role] || [];

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#102B40]/35 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary Navigation"
        className={`fixed top-3 bottom-3 left-3 z-40 flex flex-col overflow-x-hidden overflow-y-auto rounded-[22px] border border-[#E5EAF0]/80 bg-white shadow-[0_10px_32px_rgba(16,43,64,0.08)] transition-all duration-200 lg:top-4 lg:bottom-4 lg:left-4 ${
          collapsed ? "lg:w-[76px]" : "lg:w-[256px]"
        } w-[256px] ${
          mobileOpen ? "translate-x-0" : "-translate-x-[calc(100%+1.5rem)] lg:translate-x-0"
        }`}
      >
        {/* Rounded Brand Header */}
        <div
          className={`m-2.5 flex items-center rounded-[18px] bg-gradient-to-br from-[#102B40] to-[#173B57] text-white shadow-[0_4px_14px_rgba(16,43,64,0.16)] ${
            collapsed
              ? "lg:flex-col lg:gap-2.5 lg:px-2 lg:py-3"
              : "justify-between gap-2 px-3.5 py-3.5"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#287C78] text-white shadow-sm"
              aria-hidden="true"
            >
              <Layers className="h-[18px] w-[18px]" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="block truncate text-[15px] font-bold tracking-tight text-white">
                  EduAlert
                </span>
                <span className="block truncate text-[11px] text-[#BCE6E3]">
                  University Portal
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white hover:bg-white/20 lg:inline-flex"
          >
            <ChevronLeft
              className={`h-3.5 w-3.5 transition-transform duration-150 ${
                collapsed ? "rotate-180" : ""
              }`}
            />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white hover:bg-white/20 lg:hidden"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Navigation Body */}
        <div className={`flex flex-1 flex-col pb-4 pt-1 ${collapsed ? "lg:px-2.5" : "px-3.5"}`}>
          {/* Workspace Selector */}
          {collapsed ? (
            <div
              className="mb-3 hidden rounded-xl bg-[#F5F7FA] py-1.5 text-center lg:block"
              title={`Active workspace: ${roleMeta.label}`}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#173B57]">
                {role === "university" ? "ADM" : role === "teacher" ? "FAC" : "STU"}
              </span>
            </div>
          ) : (
            <div className="mb-4 rounded-2xl bg-[#F5F7FA] p-2.5">
              <label
                htmlFor="roleSelect"
                className="mb-1.5 block px-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#718096]"
              >
                Workspace
              </label>
              <div className="relative">
                <select
                  id="roleSelect"
                  value={role}
                  onChange={e => {
                    switchRole(e.target.value);
                    onCloseMobile();
                  }}
                  className="h-9 w-full appearance-none rounded-xl border border-[#E5EAF0] bg-white py-1 pr-8 pl-3 text-xs font-semibold text-[#173B57] shadow-xs hover:border-[#287C78] focus:border-[#287C78] focus:outline-none"
                >
                  {Object.values(ROLE_CONFIG).map(cfg => (
                    <option key={cfg.key} value={cfg.key}>
                      {cfg.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#173B57]"
                  aria-hidden="true"
                />
              </div>
            </div>
          )}

          {/* Navigation Links */}
          <nav aria-label="Dashboard Sections" className="flex flex-col gap-1.5">
            {sections.map((section, sectionIdx) => (
              <div
                key={section.heading}
                className={
                  collapsed && sectionIdx > 0 ? "border-t border-[#E5EAF0] pt-2" : "mb-1"
                }
              >
                {!collapsed && (
                  <p className="px-2.5 pt-1.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#718096]">
                    {section.heading}
                  </p>
                )}
                <div className="flex flex-col gap-1">
                  {section.items.map(item => {
                    const IconComponent = ICON_MAP[item.icon] || LayoutDashboard;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        title={item.label}
                        onClick={onCloseMobile}
                        className={({ isActive }) =>
                          `group flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition-all ${
                            collapsed ? "lg:justify-center lg:px-2" : ""
                          } ${
                            isActive
                              ? "bg-[#E9F2F1] font-semibold text-[#173B57] shadow-[0_2px_8px_rgba(40,124,120,0.1)]"
                              : "font-medium text-[#475569] hover:bg-[#F5F7FA] hover:text-[#173B57]"
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <IconComponent
                              className={`h-[17px] w-[17px] shrink-0 transition-colors ${
                                isActive
                                  ? "text-[#287C78]"
                                  : "text-[#718096] group-hover:text-[#173B57]"
                              }`}
                              aria-hidden="true"
                            />
                            {!collapsed && <span className="truncate">{item.label}</span>}
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Floating Student Support Desk Card */}
          {!collapsed && (
            <div className="mt-auto pt-4">
              {role === "university" ? (
                <div className="rounded-2xl bg-[#EBF1F6]/80 p-3.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#173B57]">
                    <span>System Status</span>
                    <span className="h-2 w-2 rounded-full bg-[#287C78]" aria-hidden="true" />
                  </div>
                  <p className="mt-1 mb-3 text-[11px] leading-relaxed text-[#526375]">
                    {apiHealthLabel}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate("/admin/dashboard")}
                    className="w-full rounded-xl bg-[#173B57] px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#102B40]"
                  >
                    Admin Overview
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl bg-gradient-to-br from-[#E9F2F1] to-[#EBF1F6] p-3.5">
                  <p className="text-xs font-semibold text-[#173B57]">Student Support Desk</p>
                  <p className="mt-1 mb-3 text-[11px] leading-relaxed text-[#526375]">
                    {role === "teacher"
                      ? "Refer students for advising or wellness follow-up."
                      : "Reach advising or counselling support anytime."}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      navigate(role === "teacher" ? "/teacher/referrals" : "/student/report");
                      onCloseMobile();
                    }}
                    className="w-full rounded-xl bg-[#287C78] px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1F6360]"
                  >
                    {role === "teacher" ? "Submit Referral" : "Request Support"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
