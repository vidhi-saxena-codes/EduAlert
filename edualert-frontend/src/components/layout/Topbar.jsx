import { useNavigate } from "react-router-dom";
import { Bell, Menu } from "lucide-react";
import { useRole } from "../../context/RoleContext";
import { useStudentPortal } from "../../context/StudentContext";

function getInitials(name, fallback) {
  if (!name) return fallback;
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Topbar({
  title,
  subtitle,
  apiHealth,
  notifCount = 0,
  onOpenMobileMenu
}) {
  const { role, roleMeta } = useRole();
  const { profile } = useStudentPortal();
  const navigate = useNavigate();

  const notificationsPath = `${roleMeta.basePath}/notifications`;
  const profilePath = `${roleMeta.basePath}/profile`;

  const displayName =
    role === "student" && profile?.student?.name ? profile.student.name : roleMeta.userName;
  const displayAvatar =
    role === "student" && profile?.student?.name
      ? getInitials(profile.student.name, roleMeta.avatar)
      : roleMeta.avatar;
  const displaySub =
    role === "student" && profile?.student?.studentId
      ? profile.student.studentId
      : roleMeta.userRoleLabel;

  return (
    <header className="sticky top-0 z-20 px-4 pt-3 sm:px-6 lg:px-8 lg:pt-4">
      <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between gap-4 rounded-[20px] border border-[#E5EAF0]/80 bg-white px-4 py-3 shadow-[0_6px_24px_rgba(16,43,64,0.05)] sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#F5F7FA] text-[#173B57] hover:bg-[#EBF1F6] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-[17px] font-bold tracking-tight text-[#173B57]">
                {title}
              </h1>
              <span className="hidden rounded-full bg-[#E9F2F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#287C78] sm:inline-block">
                {roleMeta.label}
              </span>
            </div>
            {subtitle && (
              <p className="mt-0.5 hidden truncate text-xs text-[#718096] md:block">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          {role === "university" && (
            <div
              className="hidden items-center gap-2 rounded-full bg-[#EBF1F6] px-3 py-1.5 text-[11px] font-semibold text-[#173B57] md:inline-flex"
              title="Backend connection status"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  apiHealth.loading
                    ? "bg-[#94A3B8]"
                    : apiHealth.databaseConnected
                    ? "bg-[#287C78]"
                    : "bg-[#B42318]"
                }`}
              />
              <span>{apiHealth.label}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate(notificationsPath)}
            aria-label="View notifications"
            title="Notifications"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#F5F7FA] text-[#173B57] hover:bg-[#E9F2F1] hover:text-[#287C78]"
          >
            <Bell className="h-[17px] w-[17px]" />
            {(role === "university" || role === "student") && notifCount > 0 && (
              <span className="tabular-nums absolute -top-1 -right-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-[#287C78] px-1 text-[10px] font-bold text-white shadow-xs">
                {notifCount > 99 ? "99+" : notifCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate(profilePath)}
            title="View profile"
            className="flex items-center gap-2.5 rounded-full border border-[#E5EAF0] bg-[#F5F7FA]/75 py-1 pr-3.5 pl-1 text-left hover:border-[#D5E2EE] hover:bg-[#EBF1F6]/70"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#173B57] text-[11px] font-bold text-white shadow-xs">
              {displayAvatar}
            </span>
            <div className="hidden sm:block">
              <span className="block text-xs font-semibold leading-tight text-[#173B57]">
                {displayName}
              </span>
              <span className="tabular-nums block text-[11px] leading-tight text-[#718096]">
                {displaySub}
              </span>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
}
