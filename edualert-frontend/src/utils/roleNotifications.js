import { adminApi } from "../services/adminApi";

export async function fetchRoleNotifications(roleName, filterRole = "", studentId = "") {
  const extra = studentId ? { studentId } : {};

  if (filterRole === "All" || filterRole === roleName) {
    const res = await adminApi.getNotifications({
      targetRole: filterRole,
      limit: 50,
      ...extra
    });
    return res.data?.notifications || [];
  }

  const [allRes, roleRes] = await Promise.all([
    adminApi.getNotifications({ targetRole: "All", limit: 50, ...extra }),
    adminApi.getNotifications({ targetRole: roleName, limit: 50, ...extra })
  ]);

  const combined = [
    ...(allRes.data?.notifications || []),
    ...(roleRes.data?.notifications || [])
  ];

  const seen = new Set();
  return combined
    .filter(item => {
      if (seen.has(item._id)) return false;
      seen.add(item._id);
      return true;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
