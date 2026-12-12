import { useState, useEffect, useCallback } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { getPageMeta } from "../../constants/navigation";
import { useRole } from "../../context/RoleContext";
import { useStudentPortal } from "../../context/StudentContext";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { useApiHealth } from "../../hooks/useApiHealth";
import { adminApi } from "../../services/adminApi";
import { fetchStudentNotifications } from "../../utils/studentNotifications";

export function AppLayout() {
  const location = useLocation();
  const { role } = useRole();
  const { activeStudentId } = useStudentPortal();
  const [collapsed, setCollapsed] = useLocalStorage("edualert_sidebar_collapsed", false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifCount, setNotifCount] = useState(0);

  const apiHealth = useApiHealth(role === "university");
  const pageMeta = getPageMeta(location.pathname);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = event => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const refreshNotifCount = useCallback(() => {
    if (role === "university") {
      return adminApi
        .getNotifications({ limit: 1 })
        .then(res => {
          setNotifCount(res?.data?.pagination?.total || 0);
        })
        .catch(() => {
          setNotifCount(0);
        });
    }
    if (role === "student" && activeStudentId) {
      return fetchStudentNotifications("", activeStudentId)
        .then(list => {
          setNotifCount(list.filter(item => !item.isRead).length);
        })
        .catch(() => {
          setNotifCount(0);
        });
    }
    setNotifCount(0);
    return Promise.resolve();
  }, [role, activeStudentId]);

  useEffect(() => {
    refreshNotifCount();
  }, [refreshNotifCount, location.pathname]);

  return (
    <div className="flex min-h-screen w-full bg-[#F5F7FA] text-[#263746]">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapse={() => setCollapsed(prev => !prev)}
        onCloseMobile={() => setMobileOpen(false)}
        apiHealthLabel={apiHealth.label}
      />

      <div
        className={`flex min-h-screen min-w-0 flex-1 flex-col transition-all duration-200 ${
          collapsed ? "lg:ml-[96px]" : "lg:ml-[276px]"
        }`}
      >
        <Topbar
          title={pageMeta.title}
          subtitle={pageMeta.subtitle}
          apiHealth={apiHealth}
          notifCount={notifCount}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1360px]">
            <Outlet context={{ apiHealth, refreshNotifCount }} />
          </div>
        </main>

        <footer className="mt-auto px-4 py-4 text-center text-[11px] text-[#718096] sm:px-7">
          © 2026 EduAlert · Student Early Warning &amp; University Support System
        </footer>
      </div>
    </div>
  );
}
