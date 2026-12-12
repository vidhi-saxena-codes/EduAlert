import apiClient from "./apiClient";

export const adminApi = {
  getHealth: () => apiClient.get("/api/health"),

  // Dashboard & Departments
  getDashboard: params => apiClient.get("/api/v1/admin/dashboard", { params }),
  getDepartments: params => apiClient.get("/api/v1/admin/departments", { params }),

  // Students
  getStudents: params => apiClient.get("/api/v1/admin/students", { params }),
  getStudentById: id => apiClient.get(`/api/v1/admin/students/${encodeURIComponent(id)}`),
  createStudent: payload => apiClient.post("/api/v1/admin/students", payload),
  updateStudent: (id, payload) =>
    apiClient.patch(`/api/v1/admin/students/${encodeURIComponent(id)}`, payload),

  // Support Requests
  getRequests: params => apiClient.get("/api/v1/admin/requests", { params }),
  getRequestById: id => apiClient.get(`/api/v1/admin/requests/${encodeURIComponent(id)}`),
  createRequest: payload => apiClient.post("/api/v1/admin/requests", payload),
  updateRequest: (id, payload) =>
    apiClient.patch(`/api/v1/admin/requests/${encodeURIComponent(id)}`, payload),

  // Appointments
  getAppointments: params => apiClient.get("/api/v1/admin/appointments", { params }),
  getAppointmentById: id => apiClient.get(`/api/v1/admin/appointments/${encodeURIComponent(id)}`),
  createAppointment: payload => apiClient.post("/api/v1/admin/appointments", payload),
  updateAppointment: (id, payload) =>
    apiClient.patch(`/api/v1/admin/appointments/${encodeURIComponent(id)}`, payload),

  // Teacher Referrals
  getReferrals: params => apiClient.get("/api/v1/admin/referrals", { params }),
  getReferralById: id => apiClient.get(`/api/v1/admin/referrals/${encodeURIComponent(id)}`),
  createReferral: payload => apiClient.post("/api/v1/admin/referrals", payload),
  updateReferral: (id, payload) =>
    apiClient.patch(`/api/v1/admin/referrals/${encodeURIComponent(id)}`, payload),

  // Early Warnings & Interventions
  getEarlyWarnings: params => apiClient.get("/api/v1/admin/early-warnings", { params }),
  getEarlyWarningById: id =>
    apiClient.get(`/api/v1/admin/early-warnings/${encodeURIComponent(id)}`),
  updateEarlyWarning: (id, payload) =>
    apiClient.patch(`/api/v1/admin/early-warnings/${encodeURIComponent(id)}`, payload),
  getWarningInterventions: id =>
    apiClient.get(`/api/v1/admin/early-warnings/${encodeURIComponent(id)}/interventions`),
  createWarningIntervention: (id, payload) =>
    apiClient.post(`/api/v1/admin/early-warnings/${encodeURIComponent(id)}/interventions`, payload),

  // Notifications
  getNotifications: params => apiClient.get("/api/v1/admin/notifications", { params }),
  createNotification: payload => apiClient.post("/api/v1/admin/notifications", payload),
  markNotificationRead: (id, isRead = true, studentId) =>
    apiClient.patch(
      `/api/v1/admin/notifications/${encodeURIComponent(id)}/read`,
      studentId ? { isRead, studentId } : { isRead }
    ),
  markAllNotificationsRead: payload =>
    apiClient.patch("/api/v1/admin/notifications/mark-all-read", payload),
  dismissNotification: (id, studentId) =>
    apiClient.patch(
      `/api/v1/admin/notifications/${encodeURIComponent(id)}/dismiss`,
      studentId ? { studentId } : {}
    )
};
