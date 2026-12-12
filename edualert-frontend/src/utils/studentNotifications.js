import { fetchRoleNotifications } from "./roleNotifications";

export function fetchStudentNotifications(filterRole = "", studentId = "") {
  return fetchRoleNotifications("Student", filterRole, studentId);
}
