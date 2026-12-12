export const ROLE_CONFIG = {
  student: {
    key: "student",
    label: "Student Dashboard",
    basePath: "/student",
    defaultPath: "/student/dashboard",
    userName: "Aarav Sharma",
    userRoleLabel: "Student",
    avatar: "ST",
    studentId: "EA2026001",
    dept: "CSM"
  },
  university: {
    key: "university",
    label: "University Admin",
    basePath: "/admin",
    defaultPath: "/admin/dashboard",
    userName: "University Admin",
    userRoleLabel: "University Administrator",
    avatar: "UA"
  },
  teacher: {
    key: "teacher",
    label: "Teacher Dashboard",
    basePath: "/teacher",
    defaultPath: "/teacher/dashboard",
    userName: "Faculty Advisor",
    userRoleLabel: "Teacher",
    avatar: "FA"
  }
};

export const ROLE_NAVIGATION = {
  university: [
    {
      heading: "OVERVIEW",
      items: [
        {
          to: "/admin/dashboard",
          label: "Dashboard",
          icon: "LayoutDashboard",
          title: "Dashboard Overview",
          subtitle: "University-wide student support telemetry and risk oversight."
        }
      ]
    },
    {
      heading: "ADMINISTRATION",
      items: [
        {
          to: "/admin/students",
          label: "Students",
          icon: "Users",
          title: "Student Management",
          subtitle: "Monitor student academic and risk indicators."
        },
        {
          to: "/admin/early-warnings",
          label: "Early Warnings",
          icon: "AlertTriangle",
          title: "Early Warnings",
          subtitle: "Prioritized student risk indicators and interventions."
        },
        {
          to: "/admin/requests",
          label: "Support Requests",
          icon: "Inbox",
          title: "Support Requests",
          subtitle: "Review and manage university support requests."
        },
        {
          to: "/admin/appointments",
          label: "Appointments",
          icon: "Calendar",
          title: "Appointment Management",
          subtitle: "Review counselling appointments and schedules."
        },
        {
          to: "/admin/referrals",
          label: "Teacher Referrals",
          icon: "ClipboardCheck",
          title: "Teacher Referrals",
          subtitle: "Review and route faculty-submitted student referrals."
        }
      ]
    },
    {
      heading: "UNIVERSITY SUPPORT",
      items: [
        {
          to: "/admin/departments",
          label: "Departments",
          icon: "Building2",
          title: "Support Departments",
          subtitle: "Explore the 12 university support departments."
        },
        {
          to: "/admin/notifications",
          label: "Notifications",
          icon: "Bell",
          title: "Notifications",
          subtitle: "Publish and review university announcements."
        }
      ]
    },
    {
      heading: "ACCOUNT",
      items: [
        {
          to: "/admin/profile",
          label: "My Profile",
          icon: "User",
          title: "My Profile",
          subtitle: "View your administrator profile information."
        }
      ]
    }
  ],
  student: [
    {
      heading: "OVERVIEW",
      items: [
        {
          to: "/student/dashboard",
          label: "Dashboard",
          icon: "LayoutDashboard",
          title: "Dashboard Overview",
          subtitle: "Welcome to your EduAlert student portal."
        },
        {
          to: "/student/academics",
          label: "My Academics",
          icon: "BookOpen",
          title: "My Academics",
          subtitle: "Track your attendance and academic performance."
        },
        {
          to: "/student/report",
          label: "Report a Problem",
          icon: "PlusCircle",
          title: "Report a Problem",
          subtitle: "Share your concern with the appropriate department."
        },
        {
          to: "/student/requests",
          label: "My Requests",
          icon: "FileText",
          title: "My Requests",
          subtitle: "Track your submitted support requests."
        },
        {
          to: "/student/appointments",
          label: "Counselling Appointments",
          icon: "Calendar",
          title: "Counselling Appointments",
          subtitle: "Request and track counselling appointments."
        }
      ]
    },
    {
      heading: "UNIVERSITY SUPPORT",
      items: [
        {
          to: "/student/departments",
          label: "Departments",
          icon: "Building2",
          title: "Support Departments",
          subtitle: "Explore university support services."
        },
        {
          to: "/student/notifications",
          label: "Notifications",
          icon: "Bell",
          title: "Notifications",
          subtitle: "Stay updated with important announcements."
        }
      ]
    },
    {
      heading: "ACCOUNT",
      items: [
        {
          to: "/student/profile",
          label: "My Profile",
          icon: "User",
          title: "My Profile",
          subtitle: "View your student profile information."
        }
      ]
    }
  ],
  teacher: [
    {
      heading: "OVERVIEW",
      items: [
        {
          to: "/teacher/dashboard",
          label: "Dashboard",
          icon: "LayoutDashboard",
          title: "Dashboard Overview",
          subtitle: "Welcome to your EduAlert teacher portal."
        }
      ]
    },
    {
      heading: "TEACHER MENU",
      items: [
        {
          to: "/teacher/students",
          label: "Assigned Students",
          icon: "Users",
          title: "Assigned Students",
          subtitle: "View your assigned students."
        },
        {
          to: "/teacher/attendance",
          label: "Attendance Monitoring",
          icon: "CalendarCheck",
          title: "Attendance Monitoring",
          subtitle: "Identify students who may need attendance support."
        },
        {
          to: "/teacher/performance",
          label: "Academic Performance",
          icon: "BarChart3",
          title: "Academic Performance",
          subtitle: "Track student academic progress."
        },
        {
          to: "/teacher/referrals",
          label: "Support Referrals",
          icon: "ClipboardCheck",
          title: "Support Referrals",
          subtitle: "Refer students to support departments."
        }
      ]
    },
    {
      heading: "UNIVERSITY SUPPORT",
      items: [
        {
          to: "/teacher/departments",
          label: "Departments",
          icon: "Building2",
          title: "Support Departments",
          subtitle: "Explore university support services."
        },
        {
          to: "/teacher/notifications",
          label: "Notifications",
          icon: "Bell",
          title: "Notifications",
          subtitle: "Stay updated with important announcements."
        }
      ]
    },
    {
      heading: "ACCOUNT",
      items: [
        {
          to: "/teacher/profile",
          label: "My Profile",
          icon: "User",
          title: "My Profile",
          subtitle: "View your faculty profile information."
        }
      ]
    }
  ]
};

export function getPageMeta(pathname) {
  for (const sections of Object.values(ROLE_NAVIGATION)) {
    for (const section of sections) {
      const match = section.items.find(item => item.to === pathname);
      if (match) return match;
    }
  }
  return {
    title: "Dashboard Overview",
    subtitle: "Welcome to your EduAlert portal."
  };
}
