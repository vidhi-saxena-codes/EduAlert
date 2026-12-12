require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const {
    Student,
    SupportRequest,
    Appointment,
    EarlyWarning,
    Intervention,
    TeacherReferral,
    Notification
} = require("../models");
const { seedDepartments } = require("./seedDepartments");
const { evaluateAllStudentsDeclineAlerts } = require("../services/declineAlertService");

const STUDENT_ACADEMIC_PROFILES = [
    {
        studentId: "STU2026001",
        name: "Aarav Sharma",
        email: "aarav.sharma@edualert.edu",
        course: "B.Tech Computer Science",
        semester: 4,
        departmentId: "DEPT-ITL",
        attendancePercentage: 88,
        marksPercentage: 82,
        cgpa: 8.35,
        attendanceHistory: [
            { month: "Jul", percentage: 90 },
            { month: "Aug", percentage: 87 },
            { month: "Sep", percentage: 84 },
            { month: "Oct", percentage: 85 },
            { month: "Nov", percentage: 87 },
            { month: "Dec", percentage: 88 }
        ],
        academicHistory: [
            { term: "Sem 1", marksPercentage: 79, sgpa: 8.1 },
            { term: "Sem 2", marksPercentage: 83, sgpa: 8.4 },
            { term: "Sem 3", marksPercentage: 84, sgpa: 8.55 },
            { term: "Sem 4", marksPercentage: 82, sgpa: 8.35 }
        ]
    },
    {
        studentId: "STU2026002",
        name: "Priya Nair",
        email: "priya.nair@edualert.edu",
        course: "B.Tech Computer Science",
        semester: 6,
        departmentId: "DEPT-TPC",
        attendancePercentage: 93,
        marksPercentage: 87,
        cgpa: 8.85,
        attendanceHistory: [
            { month: "Jul", percentage: 91 },
            { month: "Aug", percentage: 92 },
            { month: "Sep", percentage: 90 },
            { month: "Oct", percentage: 92 },
            { month: "Nov", percentage: 93 },
            { month: "Dec", percentage: 93 }
        ],
        academicHistory: [
            { term: "Sem 1", marksPercentage: 84, sgpa: 8.5 },
            { term: "Sem 2", marksPercentage: 86, sgpa: 8.7 },
            { term: "Sem 3", marksPercentage: 88, sgpa: 8.9 },
            { term: "Sem 4", marksPercentage: 89, sgpa: 9.05 },
            { term: "Sem 5", marksPercentage: 91, sgpa: 9.2 },
            { term: "Sem 6", marksPercentage: 87, sgpa: 8.75 }
        ]
    },
    {
        studentId: "STU2026003",
        name: "Rohan Kulkarni",
        email: "rohan.kulkarni@edualert.edu",
        course: "BBA Business Analytics",
        semester: 2,
        departmentId: "DEPT-ADV",
        attendancePercentage: 67,
        marksPercentage: 58,
        cgpa: 6.1,
        attendanceHistory: [
            { month: "Jul", percentage: 82 },
            { month: "Aug", percentage: 78 },
            { month: "Sep", percentage: 74 },
            { month: "Oct", percentage: 70 },
            { month: "Nov", percentage: 68 },
            { month: "Dec", percentage: 67 }
        ],
        academicHistory: [
            { term: "Sem 1", marksPercentage: 63, sgpa: 6.4 },
            { term: "Sem 2", marksPercentage: 58, sgpa: 5.8 }
        ]
    },
    {
        studentId: "STU2026004",
        name: "Ananya Verma",
        email: "ananya.verma@edualert.edu",
        course: "B.Sc Data Science",
        semester: 5,
        departmentId: "DEPT-CWC",
        attendancePercentage: 62,
        marksPercentage: 64,
        cgpa: 6.65,
        attendanceHistory: [
            { month: "Jul", percentage: 79 },
            { month: "Aug", percentage: 76 },
            { month: "Sep", percentage: 71 },
            { month: "Oct", percentage: 66 },
            { month: "Nov", percentage: 64 },
            { month: "Dec", percentage: 62 }
        ],
        academicHistory: [
            { term: "Sem 1", marksPercentage: 70, sgpa: 7.1 },
            { term: "Sem 2", marksPercentage: 68, sgpa: 6.9 },
            { term: "Sem 3", marksPercentage: 66, sgpa: 6.7 },
            { term: "Sem 4", marksPercentage: 62, sgpa: 6.35 },
            { term: "Sem 5", marksPercentage: 64, sgpa: 6.2 }
        ]
    },
    {
        studentId: "STU2026005",
        name: "Kabir Mehta",
        email: "kabir.mehta@edualert.edu",
        course: "B.Tech Electronics & Communication",
        semester: 3,
        departmentId: "DEPT-EXM",
        attendancePercentage: 52,
        marksPercentage: 44,
        cgpa: 5.2,
        attendanceHistory: [
            { month: "Jul", percentage: 75 },
            { month: "Aug", percentage: 69 },
            { month: "Sep", percentage: 63 },
            { month: "Oct", percentage: 58 },
            { month: "Nov", percentage: 55 },
            { month: "Dec", percentage: 52 }
        ],
        academicHistory: [
            { term: "Sem 1", marksPercentage: 59, sgpa: 6.0 },
            { term: "Sem 2", marksPercentage: 51, sgpa: 5.2 },
            { term: "Sem 3", marksPercentage: 44, sgpa: 4.4 }
        ]
    },
    {
        studentId: "STU2026006",
        name: "Meera Iyer",
        email: "meera.iyer@edualert.edu",
        course: "M.Sc Artificial Intelligence",
        semester: 2,
        departmentId: "DEPT-LIB",
        attendancePercentage: 84,
        marksPercentage: 79,
        cgpa: 8.1,
        attendanceHistory: [
            { month: "Jul", percentage: 72 },
            { month: "Aug", percentage: 75 },
            { month: "Sep", percentage: 78 },
            { month: "Oct", percentage: 80 },
            { month: "Nov", percentage: 82 },
            { month: "Dec", percentage: 84 }
        ],
        academicHistory: [
            { term: "Sem 1", marksPercentage: 78, sgpa: 8.0 },
            { term: "Sem 2", marksPercentage: 79, sgpa: 8.2 }
        ]
    },
    {
        studentId: "STU2026007",
        name: "Siddharth Rao",
        email: "siddharth.rao@edualert.edu",
        course: "B.Tech Mechanical Engineering",
        semester: 7,
        departmentId: "DEPT-HTF",
        attendancePercentage: 56,
        marksPercentage: 49,
        cgpa: 5.45,
        attendanceHistory: [
            { month: "Jul", percentage: 78 },
            { month: "Aug", percentage: 73 },
            { month: "Sep", percentage: 67 },
            { month: "Oct", percentage: 62 },
            { month: "Nov", percentage: 59 },
            { month: "Dec", percentage: 56 }
        ],
        academicHistory: [
            { term: "Sem 3", marksPercentage: 61, sgpa: 6.2 },
            { term: "Sem 4", marksPercentage: 57, sgpa: 5.8 },
            { term: "Sem 5", marksPercentage: 54, sgpa: 5.4 },
            { term: "Sem 6", marksPercentage: 51, sgpa: 5.1 },
            { term: "Sem 7", marksPercentage: 49, sgpa: 4.75 }
        ]
    },
    {
        studentId: "STU2026008",
        name: "Neha Deshmukh",
        email: "neha.deshmukh@edualert.edu",
        course: "BA Economics Honors",
        semester: 4,
        departmentId: "DEPT-SCH",
        attendancePercentage: 79,
        marksPercentage: 74,
        cgpa: 7.6,
        attendanceHistory: [
            { month: "Jul", percentage: 86 },
            { month: "Aug", percentage: 84 },
            { month: "Sep", percentage: 81 },
            { month: "Oct", percentage: 78 },
            { month: "Nov", percentage: 78 },
            { month: "Dec", percentage: 79 }
        ],
        academicHistory: [
            { term: "Sem 1", marksPercentage: 76, sgpa: 7.8 },
            { term: "Sem 2", marksPercentage: 75, sgpa: 7.65 },
            { term: "Sem 3", marksPercentage: 74, sgpa: 7.5 },
            { term: "Sem 4", marksPercentage: 74, sgpa: 7.45 }
        ]
    },
    {
        studentId: "STU2026009",
        name: "Vikramaditya Joshi",
        email: "vikramaditya.joshi@edualert.edu",
        course: "MCA Computer Applications",
        semester: 3,
        departmentId: "DEPT-REG",
        attendancePercentage: 71,
        marksPercentage: 61,
        cgpa: 6.45,
        attendanceHistory: [
            { month: "Jul", percentage: 64 },
            { month: "Aug", percentage: 66 },
            { month: "Sep", percentage: 68 },
            { month: "Oct", percentage: 69 },
            { month: "Nov", percentage: 70 },
            { month: "Dec", percentage: 71 }
        ],
        academicHistory: [
            { term: "Sem 1", marksPercentage: 66, sgpa: 6.75 },
            { term: "Sem 2", marksPercentage: 64, sgpa: 6.5 },
            { term: "Sem 3", marksPercentage: 61, sgpa: 6.1 }
        ]
    },
    {
        studentId: "STU2026010",
        name: "Ishita Banerjee",
        email: "ishita.banerjee@edualert.edu",
        course: "B.Tech Information Technology",
        semester: 8,
        departmentId: "DEPT-TPC",
        attendancePercentage: 95,
        marksPercentage: 90,
        cgpa: 9.15,
        attendanceHistory: [
            { month: "Jul", percentage: 92 },
            { month: "Aug", percentage: 93 },
            { month: "Sep", percentage: 94 },
            { month: "Oct", percentage: 94 },
            { month: "Nov", percentage: 95 },
            { month: "Dec", percentage: 95 }
        ],
        academicHistory: [
            { term: "Sem 4", marksPercentage: 88, sgpa: 8.95 },
            { term: "Sem 5", marksPercentage: 90, sgpa: 9.1 },
            { term: "Sem 6", marksPercentage: 91, sgpa: 9.2 },
            { term: "Sem 7", marksPercentage: 92, sgpa: 9.35 },
            { term: "Sem 8", marksPercentage: 90, sgpa: 9.15 }
        ]
    },
    {
        studentId: "DEMO-STU-001",
        name: "Riya Kapoor",
        email: "riya.kapoor@demo.edualert.edu",
        course: "B.Tech Computer Science",
        semester: 4,
        departmentId: "DEPT-ADV",
        attendancePercentage: 54,
        marksPercentage: 38,
        cgpa: 4.55,
        attendanceHistory: [
            { month: "Jul", percentage: 69 },
            { month: "Aug", percentage: 65 },
            { month: "Sep", percentage: 61 },
            { month: "Oct", percentage: 58 },
            { month: "Nov", percentage: 56 },
            { month: "Dec", percentage: 54 }
        ],
        academicHistory: [
            { term: "Sem 1", marksPercentage: 54, sgpa: 5.5 },
            { term: "Sem 2", marksPercentage: 47, sgpa: 4.8 },
            { term: "Sem 3", marksPercentage: 41, sgpa: 4.1 },
            { term: "Sem 4", marksPercentage: 38, sgpa: 3.8 }
        ]
    },
    {
        studentId: "DEMO-STU-002",
        name: "Arjun Nair",
        email: "arjun.nair@demo.edualert.edu",
        course: "B.Sc Data Science",
        semester: 5,
        departmentId: "DEPT-CWC",
        attendancePercentage: 68,
        marksPercentage: 56,
        cgpa: 6.05,
        attendanceHistory: [
            { month: "Jul", percentage: 78 },
            { month: "Aug", percentage: 75 },
            { month: "Sep", percentage: 72 },
            { month: "Oct", percentage: 70 },
            { month: "Nov", percentage: 69 },
            { month: "Dec", percentage: 68 }
        ],
        academicHistory: [
            { term: "Sem 1", marksPercentage: 64, sgpa: 6.5 },
            { term: "Sem 2", marksPercentage: 62, sgpa: 6.3 },
            { term: "Sem 3", marksPercentage: 60, sgpa: 6.0 },
            { term: "Sem 4", marksPercentage: 58, sgpa: 5.85 },
            { term: "Sem 5", marksPercentage: 56, sgpa: 5.6 }
        ]
    },
    {
        studentId: "DEMO-STU-003",
        name: "Sneha Kulkarni",
        email: "sneha.kulkarni@demo.edualert.edu",
        course: "BBA Business Analytics",
        semester: 2,
        departmentId: "DEPT-FIN",
        attendancePercentage: 91,
        marksPercentage: 84,
        cgpa: 8.55,
        attendanceHistory: [
            { month: "Jul", percentage: 87 },
            { month: "Aug", percentage: 88 },
            { month: "Sep", percentage: 89 },
            { month: "Oct", percentage: 90 },
            { month: "Nov", percentage: 90 },
            { month: "Dec", percentage: 91 }
        ],
        academicHistory: [
            { term: "Sem 1", marksPercentage: 86, sgpa: 8.7 },
            { term: "Sem 2", marksPercentage: 84, sgpa: 8.4 }
        ]
    },
    {
        studentId: "DEMO-STU-004",
        name: "Devansh Verma",
        email: "devansh.verma@demo.edualert.edu",
        course: "B.Tech Electronics & Communication",
        semester: 6,
        departmentId: "DEPT-EXM",
        attendancePercentage: 58,
        marksPercentage: 62,
        cgpa: 6.3,
        attendanceHistory: [
            { month: "Jul", percentage: 74 },
            { month: "Aug", percentage: 70 },
            { month: "Sep", percentage: 66 },
            { month: "Oct", percentage: 62 },
            { month: "Nov", percentage: 60 },
            { month: "Dec", percentage: 58 }
        ],
        academicHistory: [
            { term: "Sem 2", marksPercentage: 66, sgpa: 6.7 },
            { term: "Sem 3", marksPercentage: 64, sgpa: 6.4 },
            { term: "Sem 4", marksPercentage: 61, sgpa: 6.2 },
            { term: "Sem 5", marksPercentage: 60, sgpa: 6.0 },
            { term: "Sem 6", marksPercentage: 62, sgpa: 6.2 }
        ]
    },
    {
        studentId: "DEMO-STU-005",
        name: "Kavya Menon",
        email: "kavya.menon@demo.edualert.edu",
        course: "MCA Computer Applications",
        semester: 3,
        departmentId: "DEPT-ITL",
        attendancePercentage: 73,
        marksPercentage: 71,
        cgpa: 7.25,
        attendanceHistory: [
            { month: "Jul", percentage: 70 },
            { month: "Aug", percentage: 71 },
            { month: "Sep", percentage: 72 },
            { month: "Oct", percentage: 72 },
            { month: "Nov", percentage: 73 },
            { month: "Dec", percentage: 73 }
        ],
        academicHistory: [
            { term: "Sem 1", marksPercentage: 74, sgpa: 7.5 },
            { term: "Sem 2", marksPercentage: 72, sgpa: 7.2 },
            { term: "Sem 3", marksPercentage: 71, sgpa: 7.05 }
        ]
    }
];

const SEED_WARNINGS = [
    {
        warningId: "SEED-WARN-001",
        studentId: "STU2026001",
        departmentId: "DEPT-ITL",
        riskLevel: "Low",
        reasons: ["Temporary September attendance dip resolved following LMS lab access restore"],
        status: "Resolved"
    },
    {
        warningId: "SEED-WARN-002",
        studentId: "STU2026002",
        departmentId: "DEPT-TPC",
        riskLevel: "Low",
        reasons: ["Early-semester seminar schedule overlap resolved cleanly"],
        status: "Resolved"
    },
    {
        warningId: "SEED-WARN-003",
        studentId: "STU2026003",
        departmentId: "DEPT-ADV",
        riskLevel: "Medium",
        reasons: [
            "Attendance declined from 82% to 67% over the past term",
            "Current aggregate marks at 58% (below 60% target)"
        ],
        status: "Active"
    },
    {
        warningId: "SEED-WARN-004",
        studentId: "STU2026004",
        departmentId: "DEPT-CWC",
        riskLevel: "Medium",
        reasons: ["Attendance dipped to 62% during project submission weeks"],
        status: "Acknowledged"
    },
    {
        warningId: "SEED-WARN-005",
        studentId: "STU2026005",
        departmentId: "DEPT-EXM",
        riskLevel: "High",
        reasons: [
            "Attendance dropped to 52% (below 60% critical threshold)",
            "Aggregate marks fell to 44% across mid-semester evaluations"
        ],
        status: "Active"
    },
    {
        warningId: "SEED-WARN-006",
        studentId: "STU2026006",
        departmentId: "DEPT-LIB",
        riskLevel: "Low",
        reasons: ["Early coursework onboarding attendance check cleared (now 84%)"],
        status: "Resolved"
    },
    {
        warningId: "SEED-WARN-007",
        studentId: "STU2026007",
        departmentId: "DEPT-HTF",
        riskLevel: "High",
        reasons: [
            "Attendance fell to 56% following off-campus commute disruption",
            "Marks trending down to 49% ahead of final semester"
        ],
        status: "Active"
    },
    {
        warningId: "SEED-WARN-008",
        studentId: "STU2026008",
        departmentId: "DEPT-SCH",
        riskLevel: "Low",
        reasons: ["October attendance dip recovered back to 79%"],
        status: "Resolved"
    },
    {
        warningId: "SEED-WARN-009",
        studentId: "STU2026009",
        departmentId: "DEPT-REG",
        riskLevel: "Medium",
        reasons: ["Attendance at 71% — steady recovery from 64%, still below 75% benchmark"],
        status: "Acknowledged"
    },
    {
        warningId: "SEED-WARN-010",
        studentId: "STU2026010",
        departmentId: "DEPT-TPC",
        riskLevel: "Low",
        reasons: ["Pre-placement attendance compliance review verified"],
        status: "Resolved"
    },
    {
        warningId: "DEMO-WARN-001",
        studentId: "DEMO-STU-001",
        departmentId: "DEPT-ADV",
        riskLevel: "High",
        reasons: [
            "Attendance dropped to 54% (below 60% critical threshold)",
            "Aggregate marks at 38% (below 40% passing benchmark)"
        ],
        status: "Active"
    },
    {
        warningId: "DEMO-WARN-002",
        studentId: "DEMO-STU-002",
        departmentId: "DEPT-CWC",
        riskLevel: "Medium",
        reasons: [
            "Attendance at 68% (below 75% target)",
            "Aggregate marks at 56% requiring mid-semester review"
        ],
        status: "Acknowledged"
    },
    {
        warningId: "DEMO-WARN-003",
        studentId: "DEMO-STU-004",
        departmentId: "DEPT-EXM",
        riskLevel: "High",
        reasons: ["Attendance dropped to 58% ahead of semester examinations"],
        status: "Active"
    },
    {
        warningId: "DEMO-WARN-004",
        studentId: "DEMO-STU-003",
        departmentId: "DEPT-FIN",
        riskLevel: "Low",
        reasons: ["Tuition installment verification completed with zero academic disruption"],
        status: "Resolved"
    },
    {
        warningId: "DEMO-WARN-005",
        studentId: "DEMO-STU-005",
        departmentId: "DEPT-ITL",
        riskLevel: "Medium",
        reasons: ["Attendance at 73% — approaching 75% target with steady upward progress"],
        status: "Acknowledged"
    }
];

const SEED_INTERVENTIONS = [
    {
        interventionId: "SEED-INT-001",
        warningId: "SEED-WARN-001",
        studentId: "STU2026001",
        departmentId: "DEPT-ITL",
        actionTaken: "Resolved LMS lab portal sync issue and verified attendance logging",
        notes: "Attendance stabilized at 88% after portal reconciliation.",
        assignedTo: "IT & LMS Support Desk",
        followUpDate: new Date("2026-12-08T10:00:00.000Z")
    },
    {
        interventionId: "SEED-INT-002",
        warningId: "SEED-WARN-002",
        studentId: "STU2026002",
        departmentId: "DEPT-TPC",
        actionTaken: "Approved placement drive attendance exemption and portfolio review",
        notes: "Maintained 93% attendance and 8.85 CGPA across Semester 6.",
        assignedTo: "Training & Placement Advisor",
        followUpDate: new Date("2026-12-10T14:00:00.000Z")
    },
    {
        interventionId: "SEED-INT-003",
        warningId: "SEED-WARN-003",
        studentId: "STU2026003",
        departmentId: "DEPT-ADV",
        actionTaken: "Scheduled bi-weekly academic advising and time-management coaching",
        notes: "Created structured study plan for quantitative coursework.",
        assignedTo: "Academic Advising Desk",
        followUpDate: new Date("2026-12-21T10:30:00.000Z")
    },
    {
        interventionId: "SEED-INT-004",
        warningId: "SEED-WARN-004",
        studentId: "STU2026004",
        departmentId: "DEPT-CWC",
        actionTaken: "Connected student with peer study group and wellness check-in",
        notes: "Monitoring mid-semester workload balance.",
        assignedTo: "Counselling Team",
        followUpDate: new Date("2026-12-19T11:00:00.000Z")
    },
    {
        interventionId: "SEED-INT-005",
        warningId: "SEED-WARN-005",
        studentId: "STU2026005",
        departmentId: "DEPT-EXM",
        actionTaken: "Issued exam attendance eligibility recovery checklist and lab make-up plan",
        notes: "Requires urgent attendance catch-up over the next 3 weeks.",
        assignedTo: "Examination Cell Coordinator",
        followUpDate: new Date("2026-12-18T09:30:00.000Z")
    },
    {
        interventionId: "SEED-INT-006",
        warningId: "SEED-WARN-006",
        studentId: "STU2026006",
        departmentId: "DEPT-LIB",
        actionTaken: "Provided research database orientation and extended reading room pass",
        notes: "Attendance rose cleanly from 72% to 84%.",
        assignedTo: "Library Support Coordinator",
        followUpDate: new Date("2026-12-12T15:00:00.000Z")
    },
    {
        interventionId: "SEED-INT-007",
        warningId: "SEED-WARN-007",
        studentId: "STU2026007",
        departmentId: "DEPT-HTF",
        actionTaken: "Prioritized on-campus hostel transfer review to eliminate commute delays",
        notes: "Paired with Academic Advising to recover missed workshop hours.",
        assignedTo: "Hostel & Student Welfare Officer",
        followUpDate: new Date("2026-12-20T12:00:00.000Z")
    },
    {
        interventionId: "SEED-INT-008",
        warningId: "SEED-WARN-008",
        studentId: "STU2026008",
        departmentId: "DEPT-SCH",
        actionTaken: "Verified merit scholarship continuation criteria and attendance standing",
        notes: "Student remains eligible with 7.60 CGPA and 79% attendance.",
        assignedTo: "Scholarships Office",
        followUpDate: new Date("2026-12-14T11:00:00.000Z")
    },
    {
        interventionId: "SEED-INT-009",
        warningId: "SEED-WARN-009",
        studentId: "STU2026009",
        departmentId: "DEPT-REG",
        actionTaken: "Updated course registration schedule to eliminate morning timetable clash",
        notes: "Attendance recovering steadily from 64% to 71%.",
        assignedTo: "Registrar Academic Coordinator",
        followUpDate: new Date("2026-12-23T10:00:00.000Z")
    },
    {
        interventionId: "SEED-INT-010",
        warningId: "SEED-WARN-010",
        studentId: "STU2026010",
        departmentId: "DEPT-TPC",
        actionTaken: "Completed final-semester placement readiness verification",
        notes: "95% attendance and 9.15 CGPA confirmed.",
        assignedTo: "Training & Placement Cell",
        followUpDate: new Date("2026-12-15T16:00:00.000Z")
    },
    {
        interventionId: "DEMO-INT-001",
        warningId: "DEMO-WARN-001",
        studentId: "DEMO-STU-001",
        departmentId: "DEPT-ADV",
        actionTaken: "Assigned weekly academic mentoring check-ins and attendance recovery plan",
        notes: "Reviewed semester attendance tracker and prioritized lab catch-up sessions.",
        assignedTo: "Academic Advising Desk",
        followUpDate: new Date("2026-12-20T10:00:00.000Z")
    },
    {
        interventionId: "DEMO-INT-002",
        warningId: "DEMO-WARN-002",
        studentId: "DEMO-STU-002",
        departmentId: "DEPT-CWC",
        actionTaken: "Scheduled wellness check-in and study workload review",
        notes: "Student acknowledged mid-term workload stress and opted into weekly check-ins.",
        assignedTo: "Counselling Team",
        followUpDate: new Date("2026-12-22T11:30:00.000Z")
    },
    {
        interventionId: "DEMO-INT-003",
        warningId: "DEMO-WARN-003",
        studentId: "DEMO-STU-004",
        departmentId: "DEPT-EXM",
        actionTaken: "Issued exam attendance eligibility advisory and condonation guidance",
        notes: "Outlined required attendance recovery hours prior to final exam registration.",
        assignedTo: "Examination Cell Coordinator",
        followUpDate: new Date("2026-12-24T09:30:00.000Z")
    },
    {
        interventionId: "DEMO-INT-004",
        warningId: "DEMO-WARN-004",
        studentId: "DEMO-STU-003",
        departmentId: "DEPT-FIN",
        actionTaken: "Verified tuition installment receipt and cleared semester hold",
        notes: "Account in good standing with 91% attendance.",
        assignedTo: "Finance & Accounts Desk",
        followUpDate: new Date("2026-12-11T10:00:00.000Z")
    },
    {
        interventionId: "DEMO-INT-005",
        warningId: "DEMO-WARN-005",
        studentId: "DEMO-STU-005",
        departmentId: "DEPT-ITL",
        actionTaken: "Extended lab access window and monitored weekly attendance recovery",
        notes: "Attendance climbing toward 75% target.",
        assignedTo: "IT & LMS Support Desk",
        followUpDate: new Date("2026-12-23T14:00:00.000Z")
    }
];

const SEED_REQUESTS = [
    {
        requestId: "SEED-REQ-001",
        studentId: "STU2026001",
        studentName: "Aarav Sharma",
        departmentId: "DEPT-ITL",
        category: "LMS Access",
        title: "Course lab repository access synchronization",
        description: "Requesting permission sync for Semester 4 distributed systems lab portal.",
        priority: "Normal",
        status: "Resolved",
        assignedTo: "IT & LMS Support",
        resolutionNote: "Repository permissions synced and verified."
    },
    {
        requestId: "SEED-REQ-002",
        studentId: "STU2026002",
        studentName: "Priya Nair",
        departmentId: "DEPT-TPC",
        category: "Career Support",
        title: "Summer internship NOC letter request",
        description: "Requesting official No Objection Certificate for technical internship onboarding.",
        priority: "Normal",
        status: "Pending",
        assignedTo: null,
        resolutionNote: ""
    },
    {
        requestId: "SEED-REQ-003",
        studentId: "STU2026003",
        studentName: "Rohan Kulkarni",
        departmentId: "DEPT-ADV",
        category: "Academic Issue",
        title: "Quantitative methods peer tutoring enrollment",
        description: "Seeking additional weekly problem-solving sessions to strengthen semester coursework.",
        priority: "High",
        status: "In Progress",
        assignedTo: "Academic Advising Desk",
        resolutionNote: ""
    },
    {
        requestId: "SEED-REQ-004",
        studentId: "STU2026004",
        studentName: "Ananya Verma",
        departmentId: "DEPT-CWC",
        category: "Emotional / Wellbeing Concern",
        title: "Workshop schedule for midterm stress management",
        description: "Requesting session timings for guided academic stress and workload planning.",
        priority: "Normal",
        status: "Pending",
        assignedTo: null,
        resolutionNote: ""
    },
    {
        requestId: "SEED-REQ-005",
        studentId: "STU2026005",
        studentName: "Kabir Mehta",
        departmentId: "DEPT-EXM",
        category: "Academic Issue",
        title: "Lab attendance condonation eligibility review",
        description: "Submitting medical certificates for three missed electronics lab sessions.",
        priority: "Urgent",
        status: "Pending",
        assignedTo: "Examination Cell",
        resolutionNote: ""
    },
    {
        requestId: "SEED-REQ-006",
        studentId: "STU2026006",
        studentName: "Meera Iyer",
        departmentId: "DEPT-LIB",
        category: "Facility Issue",
        title: "Remote access to IEEE digital research journals",
        description: "Need off-campus VPN credentials linked to student library card.",
        priority: "Normal",
        status: "Resolved",
        assignedTo: "Library Support",
        resolutionNote: "Digital library credentials activated."
    },
    {
        requestId: "SEED-REQ-007",
        studentId: "STU2026007",
        studentName: "Siddharth Rao",
        departmentId: "DEPT-HTF",
        category: "Facility Issue",
        title: "On-campus hostel room allocation request",
        description: "Long daily commute is impacting morning lecture attendance; requesting campus accommodation.",
        priority: "High",
        status: "In Progress",
        assignedTo: "Hostel Administration",
        resolutionNote: ""
    },
    {
        requestId: "SEED-REQ-008",
        studentId: "STU2026008",
        studentName: "Neha Deshmukh",
        departmentId: "DEPT-SCH",
        category: "Financial Issue",
        title: "Merit scholarship renewal verification form",
        description: "Requesting department sign-off on Semester 4 scholarship continuation certificate.",
        priority: "Normal",
        status: "Pending",
        assignedTo: null,
        resolutionNote: ""
    },
    {
        requestId: "SEED-REQ-009",
        studentId: "STU2026009",
        studentName: "Vikramaditya Joshi",
        departmentId: "DEPT-REG",
        category: "Administrative Issue",
        title: "Elective batch transfer timetable conflict fix",
        description: "Two morning electives overlapped on Tuesday, impacting attendance records.",
        priority: "Normal",
        status: "Resolved",
        assignedTo: "Registrar Office",
        resolutionNote: "Moved to afternoon lab section B."
    },
    {
        requestId: "SEED-REQ-010",
        studentId: "STU2026010",
        studentName: "Ishita Banerjee",
        departmentId: "DEPT-REG",
        category: "Administrative Issue",
        title: "Official provisional transcript copy",
        description: "Requesting sealed academic transcript through Semester 7 for graduate applications.",
        priority: "Normal",
        status: "Resolved",
        assignedTo: "Registrar Records Desk",
        resolutionNote: "Signed transcript ready for collection."
    },
    {
        requestId: "DEMO-REQ-001",
        studentId: "DEMO-STU-001",
        studentName: "Riya Kapoor",
        departmentId: "DEPT-ADV",
        category: "Academic Support",
        title: "Request for remedial tutoring schedule",
        description: "Seeking extra lab practice hours to improve core coursework standing.",
        priority: "High",
        status: "In Progress",
        assignedTo: "Academic Advising Team",
        resolutionNote: ""
    },
    {
        requestId: "DEMO-REQ-002",
        studentId: "DEMO-STU-001",
        studentName: "Riya Kapoor",
        departmentId: "DEPT-LIB",
        category: "Library Access",
        title: "Digital textbook access activation",
        description: "Request to restore remote access for semester reference e-books.",
        priority: "Normal",
        status: "Resolved",
        assignedTo: "Library Helpdesk",
        resolutionNote: "Remote credentials refreshed for current semester."
    },
    {
        requestId: "DEMO-REQ-003",
        studentId: "DEMO-STU-002",
        studentName: "Arjun Nair",
        departmentId: "DEPT-CWC",
        category: "Wellness Support",
        title: "Exam stress management workshop registration",
        description: "Requesting group stress-management guidance prior to upcoming assessments.",
        priority: "Normal",
        status: "Pending",
        assignedTo: null,
        resolutionNote: ""
    },
    {
        requestId: "DEMO-REQ-004",
        studentId: "DEMO-STU-003",
        studentName: "Sneha Kulkarni",
        departmentId: "DEPT-FIN",
        category: "Fee Receipt",
        title: "Semester tuition receipt copy for scholarship renewal",
        description: "Requesting official fee clearance receipt needed for scholarship verification.",
        priority: "Normal",
        status: "Resolved",
        assignedTo: "Finance Counter",
        resolutionNote: "Verified receipt issued to student portal record."
    },
    {
        requestId: "DEMO-REQ-005",
        studentId: "DEMO-STU-004",
        studentName: "Devansh Verma",
        departmentId: "DEPT-EXM",
        category: "Attendance & Exams",
        title: "Medical leave attendance adjustment query",
        description: "Submitting medical documentation for review of missed lab sessions.",
        priority: "Urgent",
        status: "In Progress",
        assignedTo: "Examination Cell",
        resolutionNote: ""
    },
    {
        requestId: "DEMO-REQ-006",
        studentId: "DEMO-STU-005",
        studentName: "Kavya Menon",
        departmentId: "DEPT-ITL",
        category: "LMS Access",
        title: "Course portal assignment upload timeout",
        description: "Reporting intermittent timeout when uploading project archives on LMS.",
        priority: "Normal",
        status: "Pending",
        assignedTo: null,
        resolutionNote: ""
    }
];

const SEED_APPOINTMENTS = [
    {
        appointmentId: "SEED-APT-001",
        studentId: "STU2026001",
        studentName: "Aarav Sharma",
        reason: "Academic Pressure",
        preferredDate: new Date("2026-12-09T00:00:00.000Z"),
        note: "Semester 4 elective planning discussion.",
        status: "Completed",
        scheduledAt: new Date("2026-12-10T10:30:00.000Z"),
        counsellorName: "Counselling Team",
        adminNote: "Completed check-in."
    },
    {
        appointmentId: "SEED-APT-002",
        studentId: "STU2026002",
        studentName: "Priya Nair",
        reason: "Personal Concern",
        preferredDate: new Date("2026-12-18T00:00:00.000Z"),
        note: "Balancing placement interviews with final-year project milestones.",
        status: "Approved",
        scheduledAt: new Date("2026-12-18T14:00:00.000Z"),
        counsellorName: "Counselling Team",
        adminNote: "Student Wellness Center, Room 102."
    },
    {
        appointmentId: "SEED-APT-003",
        studentId: "STU2026003",
        studentName: "Rohan Kulkarni",
        reason: "Academic Pressure",
        preferredDate: new Date("2026-12-20T00:00:00.000Z"),
        note: "Looking for structured study routines and attendance recovery guidance.",
        status: "Pending",
        scheduledAt: null,
        counsellorName: null,
        adminNote: ""
    },
    {
        appointmentId: "SEED-APT-004",
        studentId: "STU2026005",
        studentName: "Kabir Mehta",
        reason: "Stress or Anxiety",
        preferredDate: new Date("2026-12-17T00:00:00.000Z"),
        note: "Requesting confidential guidance on catching up after missed classes.",
        status: "Pending",
        scheduledAt: null,
        counsellorName: null,
        adminNote: ""
    },
    {
        appointmentId: "SEED-APT-005",
        studentId: "STU2026006",
        studentName: "Meera Iyer",
        reason: "Emotional Wellbeing",
        preferredDate: new Date("2026-12-07T00:00:00.000Z"),
        note: "Initial postgraduate transition check-in.",
        status: "Completed",
        scheduledAt: new Date("2026-12-08T11:30:00.000Z"),
        counsellorName: "Counselling Team",
        adminNote: "Follow-up completed."
    },
    {
        appointmentId: "SEED-APT-006",
        studentId: "STU2026007",
        studentName: "Siddharth Rao",
        reason: "Stress or Anxiety",
        preferredDate: new Date("2026-12-16T00:00:00.000Z"),
        note: "Commute fatigue affecting attendance and focus.",
        status: "Approved",
        scheduledAt: new Date("2026-12-16T15:30:00.000Z"),
        counsellorName: "Counselling Team",
        adminNote: "Confirmed at Wellness Center."
    },
    {
        appointmentId: "SEED-APT-007",
        studentId: "STU2026008",
        studentName: "Neha Deshmukh",
        reason: "Personal Concern",
        preferredDate: new Date("2026-12-22T00:00:00.000Z"),
        note: "Requesting guidance for balancing research seminar deadlines.",
        status: "Pending",
        scheduledAt: null,
        counsellorName: null,
        adminNote: ""
    },
    {
        appointmentId: "SEED-APT-008",
        studentId: "STU2026009",
        studentName: "Vikramaditya Joshi",
        reason: "Academic Pressure",
        preferredDate: new Date("2026-12-17T00:00:00.000Z"),
        note: "Follow-up after timetable adjustment.",
        status: "Approved",
        scheduledAt: new Date("2026-12-17T12:00:00.000Z"),
        counsellorName: "Counselling Team",
        adminNote: "Room 201, Counselling Wing."
    },
    {
        appointmentId: "SEED-APT-009",
        studentId: "STU2026010",
        studentName: "Ishita Banerjee",
        reason: "Other",
        preferredDate: new Date("2026-12-05T00:00:00.000Z"),
        note: "Postgraduate application transition consultation.",
        status: "Completed",
        scheduledAt: new Date("2026-12-06T16:00:00.000Z"),
        counsellorName: "Counselling Team",
        adminNote: "Session completed."
    },
    {
        appointmentId: "DEMO-APT-001",
        studentId: "DEMO-STU-001",
        studentName: "Riya Kapoor",
        reason: "Academic Pressure",
        preferredDate: new Date("2026-12-18T00:00:00.000Z"),
        note: "Would appreciate study planning support for semester recovery.",
        status: "Pending",
        scheduledAt: null,
        counsellorName: null,
        adminNote: ""
    },
    {
        appointmentId: "DEMO-APT-002",
        studentId: "DEMO-STU-001",
        studentName: "Riya Kapoor",
        reason: "Stress or Anxiety",
        preferredDate: new Date("2026-12-15T00:00:00.000Z"),
        note: "Follow-up wellness check-in session.",
        status: "Approved",
        scheduledAt: new Date("2026-12-16T11:00:00.000Z"),
        counsellorName: "Counselling Team",
        adminNote: "Student Wellness Center, Room 204."
    },
    {
        appointmentId: "DEMO-APT-003",
        studentId: "DEMO-STU-002",
        studentName: "Arjun Nair",
        reason: "Emotional Wellbeing",
        preferredDate: new Date("2026-12-19T00:00:00.000Z"),
        note: "Appointment awaiting review and assignment.",
        status: "Pending",
        scheduledAt: null,
        counsellorName: null,
        adminNote: ""
    },
    {
        appointmentId: "DEMO-APT-004",
        studentId: "DEMO-STU-003",
        studentName: "Sneha Kulkarni",
        reason: "Personal Concern",
        preferredDate: new Date("2026-12-10T00:00:00.000Z"),
        note: "General academic transition check-in.",
        status: "Completed",
        scheduledAt: new Date("2026-12-11T15:00:00.000Z"),
        counsellorName: "Counselling Team",
        adminNote: "Session completed."
    },
    {
        appointmentId: "DEMO-APT-005",
        studentId: "DEMO-STU-004",
        studentName: "Devansh Verma",
        reason: "Academic Pressure",
        preferredDate: new Date("2026-12-21T00:00:00.000Z"),
        note: "Request to discuss attendance recovery and upcoming semester exams.",
        status: "Pending",
        scheduledAt: null,
        counsellorName: null,
        adminNote: ""
    },
    {
        appointmentId: "DEMO-APT-006",
        studentId: "DEMO-STU-005",
        studentName: "Kavya Menon",
        reason: "Stress or Anxiety",
        preferredDate: new Date("2026-12-17T00:00:00.000Z"),
        note: "Check-in for balancing project deadlines.",
        status: "Approved",
        scheduledAt: new Date("2026-12-17T14:30:00.000Z"),
        counsellorName: "Counselling Team",
        adminNote: "Confirmed with Student Wellness Desk."
    }
];

const SEED_REFERRALS = [
    {
        referralId: "SEED-REF-001",
        studentId: "STU2026003",
        studentName: "Rohan Kulkarni",
        teacherName: "Faculty Advisor",
        departmentId: "DEPT-ADV",
        reason: "Attendance declined to 67% with mid-semester marks at 58%; recommended for advising follow-up.",
        status: "Under Review"
    },
    {
        referralId: "SEED-REF-002",
        studentId: "STU2026005",
        studentName: "Kabir Mehta",
        teacherName: "Faculty Advisor",
        departmentId: "DEPT-EXM",
        reason: "Urgent exam attendance eligibility check and lab catch-up planning required.",
        status: "Pending"
    },
    {
        referralId: "SEED-REF-003",
        studentId: "STU2026007",
        studentName: "Siddharth Rao",
        teacherName: "Faculty Advisor",
        departmentId: "DEPT-HTF",
        reason: "Student experiencing daily commute delays affecting morning workshop attendance.",
        status: "Under Review"
    },
    {
        referralId: "DEMO-REF-001",
        studentId: "DEMO-STU-001",
        studentName: "Riya Kapoor",
        teacherName: "Faculty Advisor",
        departmentId: "DEPT-ADV",
        reason: "Attendance dropped below 60% and lab assessments require guided academic mentoring.",
        status: "Under Review"
    },
    {
        referralId: "DEMO-REF-002",
        studentId: "DEMO-STU-002",
        studentName: "Arjun Nair",
        teacherName: "Faculty Advisor",
        departmentId: "DEPT-CWC",
        reason: "Student reported workload stress ahead of mid-semester evaluations.",
        status: "Pending"
    },
    {
        referralId: "DEMO-REF-003",
        studentId: "DEMO-STU-004",
        studentName: "Devansh Verma",
        teacherName: "Faculty Advisor",
        departmentId: "DEPT-EXM",
        reason: "Attendance eligibility review needed before final examination registration.",
        status: "Under Review"
    },
    {
        referralId: "DEMO-REF-004",
        studentId: "DEMO-STU-005",
        studentName: "Kavya Menon",
        teacherName: "Faculty Advisor",
        departmentId: "DEPT-ITL",
        reason: "LMS submission interruption reported during coursework deadline week.",
        status: "Resolved"
    }
];

const SEED_NOTIFICATIONS = [
    {
        title: "Mid-Semester Attendance & Support Desk Hours",
        message: "Academic Advising and the Counselling Team have extended drop-in hours Monday through Friday for student support check-ins.",
        targetRole: "Student"
    },
    {
        title: "End-of-Term Academic Recovery Workshops Open",
        message: "Students seeking extra lab practice or quantitative tutoring can coordinate with Academic Advising through Support Requests.",
        targetRole: "Student"
    },
    {
        title: "Early Warning Review & Referral Guidelines",
        message: "Faculty advisors can submit student support referrals directly from the Teacher workspace for attendance or academic follow-up.",
        targetRole: "Teacher"
    },
    {
        title: "Semester Wellness & Academic Support Portal Active",
        message: "Students can submit departmental support tickets and book confidential counselling sessions directly through EduAlert.",
        targetRole: "All"
    }
];

const syncStudentAcademicProfiles = async () => {
    let inserted = 0;
    let enriched = 0;
    let unchanged = 0;

    for (const profile of STUDENT_ACADEMIC_PROFILES) {
        const existing = await Student.findOne({ studentId: profile.studentId }).lean();
        if (!existing) {
            await Student.create(profile);
            inserted += 1;
            continue;
        }

        const backfills = {};
        if (!existing.departmentId) backfills.departmentId = profile.departmentId;
        if (typeof existing.attendancePercentage !== "number") {
            backfills.attendancePercentage = profile.attendancePercentage;
        }
        if (typeof existing.marksPercentage !== "number") {
            backfills.marksPercentage = profile.marksPercentage;
        }
        if (typeof existing.cgpa !== "number") {
            backfills.cgpa = profile.cgpa;
        }
        if (!Array.isArray(existing.attendanceHistory) || existing.attendanceHistory.length === 0) {
            backfills.attendanceHistory = profile.attendanceHistory;
        }
        if (!Array.isArray(existing.academicHistory) || existing.academicHistory.length === 0) {
            backfills.academicHistory = profile.academicHistory;
        }

        if (Object.keys(backfills).length > 0) {
            await Student.updateOne({ _id: existing._id }, { $set: backfills });
            enriched += 1;
        } else {
            unchanged += 1;
        }
    }

    return {
        total: STUDENT_ACADEMIC_PROFILES.length,
        inserted,
        enriched,
        unchanged
    };
};

const upsertInsertOnly = async (Model, keyField, records) => {
    if (!records.length) {
        return { total: 0, inserted: 0, existing: 0 };
    }

    const operations = records.map(doc => ({
        updateOne: {
            filter: { [keyField]: doc[keyField] },
            update: { $setOnInsert: doc },
            upsert: true
        }
    }));

    const result = await Model.bulkWrite(operations, { ordered: true });
    const inserted = result.upsertedCount || 0;
    return {
        total: records.length,
        inserted,
        existing: records.length - inserted
    };
};

/**
 * Cleans legacy "[Demo]" / "Demo " prefixes from previously seeded DEMO-* records
 * without modifying any user-created records.
 */
const sanitizeLegacyDemoCopy = async () => {
    await Notification.deleteMany({ title: /^\[Demo\]\s*/i });

    const cleanUpdates = [
        ...SEED_REQUESTS.filter(r => r.requestId.startsWith("DEMO-")).map(r =>
            SupportRequest.updateOne(
                { requestId: r.requestId, title: /^\[Demo\]/i },
                { $set: { title: r.title, description: r.description } }
            )
        ),
        ...SEED_INTERVENTIONS.filter(i => i.interventionId.startsWith("DEMO-")).map(i =>
            Intervention.updateOne(
                { interventionId: i.interventionId, notes: /^Demo/i },
                { $set: { notes: i.notes } }
            )
        ),
        ...SEED_APPOINTMENTS.filter(a => a.appointmentId.startsWith("DEMO-")).map(a =>
            Appointment.updateOne(
                { appointmentId: a.appointmentId, note: /^Demo/i },
                { $set: { note: a.note, adminNote: a.adminNote } }
            )
        ),
        ...SEED_REFERRALS.filter(r => r.referralId.startsWith("DEMO-")).map(r =>
            TeacherReferral.updateOne(
                { referralId: r.referralId, reason: /^Demo/i },
                { $set: { reason: r.reason } }
            )
        )
    ];

    await Promise.all(cleanUpdates);
};

const seedNotificationsIdempotently = async () => {
    let inserted = 0;
    for (const item of SEED_NOTIFICATIONS) {
        const exists = await Notification.findOne({
            title: item.title,
            targetRole: item.targetRole
        }).lean();
        if (!exists) {
            await Notification.create(item);
            inserted += 1;
        }
    }
    return {
        total: SEED_NOTIFICATIONS.length,
        inserted,
        existing: SEED_NOTIFICATIONS.length - inserted
    };
};

const seedDemoData = async () => {
    const deptSummary = await seedDepartments();
    const studentSummary = await syncStudentAcademicProfiles();
    await sanitizeLegacyDemoCopy();

    const warningSummary = await upsertInsertOnly(EarlyWarning, "warningId", SEED_WARNINGS);
    const interventionSummary = await upsertInsertOnly(Intervention, "interventionId", SEED_INTERVENTIONS);
    const requestSummary = await upsertInsertOnly(SupportRequest, "requestId", SEED_REQUESTS);
    const appointmentSummary = await upsertInsertOnly(Appointment, "appointmentId", SEED_APPOINTMENTS);
    const referralSummary = await upsertInsertOnly(TeacherReferral, "referralId", SEED_REFERRALS);
    const notificationSummary = await seedNotificationsIdempotently();
    const declineSummary = await evaluateAllStudentsDeclineAlerts();

    return {
        departments: deptSummary,
        students: studentSummary,
        earlyWarnings: warningSummary,
        interventions: interventionSummary,
        supportRequests: requestSummary,
        appointments: appointmentSummary,
        referrals: referralSummary,
        notifications: notificationSummary,
        declineAlerts: declineSummary
    };
};

const runDemoSeeder = async () => {
    try {
        await connectDB();
        const summary = await seedDemoData();
        console.log("Student dataset seeding summary (idempotent, existing values preserved):");
        console.log(`- Departments: ${summary.departments.total} checked (${summary.departments.upsertedCount} inserted)`);
        console.log(
            `- Students: ${summary.students.inserted} inserted, ` +
            `${summary.students.enriched} backfilled with academic/CGPA/history fields, ` +
            `${summary.students.unchanged} already complete`
        );
        console.log(`- Early Warnings: ${summary.earlyWarnings.inserted} inserted, ${summary.earlyWarnings.existing} already existed`);
        console.log(`- Interventions: ${summary.interventions.inserted} inserted, ${summary.interventions.existing} already existed`);
        console.log(`- Support Requests: ${summary.supportRequests.inserted} inserted, ${summary.supportRequests.existing} already existed`);
        console.log(`- Appointments: ${summary.appointments.inserted} inserted, ${summary.appointments.existing} already existed`);
        console.log(`- Referrals: ${summary.referrals.inserted} inserted, ${summary.referrals.existing} already existed`);
        console.log(`- Notifications: ${summary.notifications.inserted} inserted, ${summary.notifications.existing} already existed`);
        console.log(`- Automatic Decline Alerts: ${summary.declineAlerts.activeDeclineAlerts} active across ${summary.declineAlerts.studentsEvaluated} students`);
    } catch (error) {
        console.error("Student seeding failed:", error.message);
        process.exitCode = 1;
    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.connection.close();
        }
    }
};

if (require.main === module) {
    runDemoSeeder();
}

module.exports = {
    STUDENT_ACADEMIC_PROFILES,
    SEED_WARNINGS,
    SEED_INTERVENTIONS,
    SEED_REQUESTS,
    SEED_APPOINTMENTS,
    SEED_REFERRALS,
    SEED_NOTIFICATIONS,
    seedDemoData
};
