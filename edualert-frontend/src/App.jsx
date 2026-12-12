import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { RoleProvider } from "./context/RoleContext";
import { StudentProvider } from "./context/StudentContext";
import { ToastProvider } from "./components/common/ToastProvider";
import { AdminLayout } from "./layouts/AdminLayout";
import { StudentLayout } from "./layouts/StudentLayout";
import { TeacherLayout } from "./layouts/TeacherLayout";
import { ProfilePage } from "./pages/shared/ProfilePage";
import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import { AdminStudentsPage } from "./pages/admin/AdminStudentsPage";
import { AdminEarlyWarningsPage } from "./pages/admin/AdminEarlyWarningsPage";
import { AdminRequestsPage } from "./pages/admin/AdminRequestsPage";
import { AdminAppointmentsPage } from "./pages/admin/AdminAppointmentsPage";
import { AdminDepartmentsPage } from "./pages/admin/AdminDepartmentsPage";
import { AdminNotificationsPage } from "./pages/admin/AdminNotificationsPage";
import { AdminTeacherReferralsPage } from "./pages/admin/AdminTeacherReferralsPage";
import { StudentDashboardPage } from "./pages/student/StudentDashboardPage";
import { StudentAcademicsPage } from "./pages/student/StudentAcademicsPage";
import { StudentReportPage } from "./pages/student/StudentReportPage";
import { StudentRequestsPage } from "./pages/student/StudentRequestsPage";
import { StudentAppointmentsPage } from "./pages/student/StudentAppointmentsPage";
import { StudentDepartmentsPage } from "./pages/student/StudentDepartmentsPage";
import { StudentNotificationsPage } from "./pages/student/StudentNotificationsPage";
import { TeacherDashboardPage } from "./pages/teacher/TeacherDashboardPage";
import { TeacherStudentsPage } from "./pages/teacher/TeacherStudentsPage";
import { TeacherAttendancePage } from "./pages/teacher/TeacherAttendancePage";
import { TeacherPerformancePage } from "./pages/teacher/TeacherPerformancePage";
import { TeacherReferralsPage } from "./pages/teacher/TeacherReferralsPage";
import { TeacherDepartmentsPage } from "./pages/teacher/TeacherDepartmentsPage";
import { TeacherNotificationsPage } from "./pages/teacher/TeacherNotificationsPage";

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <RoleProvider>
          <StudentProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/student/dashboard" replace />} />

            {/* University Admin Routes */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="students" element={<AdminStudentsPage />} />
              <Route path="early-warnings" element={<AdminEarlyWarningsPage />} />
              <Route path="requests" element={<AdminRequestsPage />} />
              <Route path="appointments" element={<AdminAppointmentsPage />} />
              <Route path="referrals" element={<AdminTeacherReferralsPage />} />
              <Route path="departments" element={<AdminDepartmentsPage />} />
              <Route path="notifications" element={<AdminNotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            {/* Student Routes */}
            <Route path="/student" element={<StudentLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<StudentDashboardPage />} />
              <Route path="academics" element={<StudentAcademicsPage />} />
              <Route path="report" element={<StudentReportPage />} />
              <Route path="requests" element={<StudentRequestsPage />} />
              <Route path="appointments" element={<StudentAppointmentsPage />} />
              <Route path="departments" element={<StudentDepartmentsPage />} />
              <Route path="notifications" element={<StudentNotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            {/* Teacher Routes */}
            <Route path="/teacher" element={<TeacherLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<TeacherDashboardPage />} />
              <Route path="students" element={<TeacherStudentsPage />} />
              <Route path="attendance" element={<TeacherAttendancePage />} />
              <Route path="performance" element={<TeacherPerformancePage />} />
              <Route path="referrals" element={<TeacherReferralsPage />} />
              <Route path="departments" element={<TeacherDepartmentsPage />} />
              <Route path="notifications" element={<TeacherNotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<Navigate to="/student/dashboard" replace />} />
          </Routes>
          </StudentProvider>
        </RoleProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
