import { createContext, useContext, useMemo, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ROLE_CONFIG } from "../constants/navigation";

const RoleContext = createContext(null);

export function resolveRoleFromPath(pathname) {
  if (pathname.startsWith("/admin")) return "university";
  if (pathname.startsWith("/teacher")) return "teacher";
  return "student";
}

export function RoleProvider({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const role = resolveRoleFromPath(location.pathname);
  const roleMeta = ROLE_CONFIG[role] || ROLE_CONFIG.student;

  const switchRole = useCallback(
    nextRole => {
      const target = ROLE_CONFIG[nextRole] || ROLE_CONFIG.student;
      navigate(target.defaultPath);
    },
    [navigate]
  );

  const value = useMemo(
    () => ({
      role,
      roleMeta,
      switchRole
    }),
    [role, roleMeta, switchRole]
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) {
    throw new Error("useRole must be used within a RoleProvider.");
  }
  return ctx;
}
