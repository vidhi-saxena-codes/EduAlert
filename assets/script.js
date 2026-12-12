/* =========================================
   EDUALERT - COMPLETE JAVASCRIPT
   ========================================= */

/* 1. STUDENT DETAILS */

const CURRENT_STUDENT = {
    id: "EA2026001",
    name: "Aarav Sharma",
    dept: "CSM"
};

let currentRole = "student";
let currentPage = "overview";
let performanceChart = null;

/* 2. UNIVERSITY SUPPORT DEPARTMENTS */

const departments = [
    "Academic Support",
    "Counselling & Wellbeing",
    "Career Guidance & Placement",
    "Financial Aid & Scholarships",
    "Health & Medical Support",
    "Hostel & Accommodation",
    "Transport Services",
    "Library Services",
    "IT & Technical Support",
    "Infrastructure & Facilities",
    "Anti-Ragging & Student Safety",
    "Administration & Grievances"
];

/* 3. SAMPLE STUDENT DATA */

const students = [
    {
        id: "EA2026001",
        name: "Aarav Sharma",
        dept: "CSM",
        attendance: 85,
        marks: 82
    },
    {
        id: "EA2026002",
        name: "Priya Reddy",
        dept: "CSE",
        attendance: 68,
        marks: 72
    },
    {
        id: "EA2026003",
        name: "Rahul Kumar",
        dept: "AIML",
        attendance: 55,
        marks: 38
    },
    {
        id: "EA2026004",
        name: "Sneha Patel",
        dept: "CSM",
        attendance: 92,
        marks: 88
    },
    {
        id: "EA2026005",
        name: "Arjun Rao",
        dept: "ECE",
        attendance: 72,
        marks: 55
    },
    {
        id: "EA2026006",
        name: "Ananya Singh",
        dept: "CSE",
        attendance: 88,
        marks: 91
    },
    {
        id: "EA2026007",
        name: "Kiran Reddy",
        dept: "CSM",
        attendance: 61,
        marks: 45
    }
];

/* 4. SAMPLE ACADEMIC SUBJECTS */

const subjects = [
    {
        subject: "Machine Learning",
        faculty: "Dr. Kumar",
        marks: 88
    },
    {
        subject: "Deep Learning",
        faculty: "Dr. Priya",
        marks: 82
    },
    {
        subject: "Database Management",
        faculty: "Mr. Rahul",
        marks: 78
    },
    {
        subject: "Computer Networks",
        faculty: "Mrs. Sneha",
        marks: 85
    },
    {
        subject: "Operating Systems",
        faculty: "Dr. Arjun",
        marks: 76
    }
];

/* 5. LOCAL STORAGE */

function loadData(key, defaultValue) {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : defaultValue;
    } catch (error) {
        console.error("Storage reading error:", error);
        return defaultValue;
    }
}

function saveData(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

let requests = loadData("edualert_requests", [
    {
        id: "EA101",
        studentId: "EA2026002",
        studentName: "Priya Reddy",
        department: "Academic Support",
        category: "Academic Issue",
        title: "Difficulty understanding subjects",
        description: "Needs academic guidance.",
        priority: "High",
        status: "Pending",
        date: "2026-12-10"
    },
    {
        id: "EA102",
        studentId: "EA2026003",
        studentName: "Rahul Kumar",
        department: "Academic Support",
        category: "Academic Issue",
        title: "Academic performance concern",
        description: "Needs additional academic support.",
        priority: "Urgent",
        status: "In Progress",
        date: "2026-12-11"
    },
    {
        id: "EA103",
        studentId: "EA2026005",
        studentName: "Arjun Rao",
        department: "Hostel & Accommodation",
        category: "Facility Issue",
        title: "Hostel maintenance issue",
        description: "Reported a room maintenance problem.",
        priority: "Normal",
        status: "Resolved",
        date: "2026-12-09"
    }
]);

let appointments = loadData("edualert_appointments", []);

let teacherReferrals = loadData(
    "edualert_teacher_referrals",
    []
);

/* 6. HELPER FUNCTIONS */

function getStudent(id) {
    return students.find(student => student.id === id);
}

function getGrade(marks) {
    if (marks >= 85) return "A";
    if (marks >= 75) return "B+";
    if (marks >= 60) return "B";
    if (marks >= 40) return "C";
    return "Needs Support";
}

function getRisk(student) {
    if (student.attendance < 60 || student.marks < 40) {
        return "High";
    }

    if (student.attendance < 75 || student.marks < 60) {
        return "Medium";
    }

    return "Low";
}

function statusBadge(status) {
    let className = "pending";

    if (status === "Resolved" || status === "Approved") {
        className = "resolved";
    } else if (status === "In Progress") {
        className = "in-progress";
    } else if (status === "Urgent") {
        className = "urgent";
    }

    return `<span class="status ${className}">${status}</span>`;
}

function riskBadge(risk) {
    let className = "resolved";

    if (risk === "High") {
        className = "urgent";
    } else if (risk === "Medium") {
        className = "pending";
    }

    return `<span class="status ${className}">${risk}</span>`;
}

function formatDate(date) {
    if (!date) return "-";

    return new Date(date + "T00:00:00").toLocaleDateString(
        "en-IN",
        {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }
    );
}

function emptyRow(columns, message) {
    return `<tr><td colspan="${columns}" style="text-align:center;padding:25px;color:#888;">${message}</td></tr>`;
}

/* 7. ROLE SWITCHING */

function switchRole() {
    const select = document.getElementById("roleSelect");

    currentRole = select.value;

    const roleDetails = {
        student: {
            name: CURRENT_STUDENT.name,
            role: "Student",
            avatar: "ST",
            welcome: "Your wellbeing matters!",
            message: "Get the right support at the right time."
        },
        teacher: {
            name: "Dr. Teacher",
            role: "Teacher",
            avatar: "TR",
            welcome: "Welcome, Teacher!",
            message: "Monitor student progress and provide timely support."
        },
        university: {
            name: "University Admin",
            role: "University Administrator",
            avatar: "UA",
            welcome: "University Support Overview",
            message: "Monitor student wellbeing and university support activities."
        }
    };

    const details = roleDetails[currentRole];

    document.getElementById("topName").textContent = details.name;
    document.getElementById("topRole").textContent = details.role;
    document.getElementById("topAvatar").textContent = details.avatar;

    document.getElementById("welcomeTitle").textContent = details.welcome;
    document.getElementById("welcomeText").textContent = details.message;

    document.querySelectorAll(".student-only").forEach(item => {
        item.style.display = currentRole === "student" ? "flex" : "none";
    });

    document.querySelectorAll(".university-only").forEach(item => {
        item.style.display = currentRole === "university" ? "flex" : "none";
    });

    document.querySelectorAll(".teacher-only").forEach(item => {
        item.style.display = currentRole === "teacher" ? "flex" : "none";
    });

    currentPage = "overview";

    showPage("overview");

    updateDashboard();
    renderProfile();
}

/* 8. PAGE NAVIGATION */

const pageTitles = {
    overview: ["Dashboard Overview", "Welcome to your EduAlert portal."],
    academics: ["My Academics", "Track your academic progress."],
    report: ["Report a Problem", "Share your concern with the university."],
    myrequests: ["My Requests", "Track your submitted support requests."],
    appointments: ["Counselling Appointments", "Request and track appointments."],
    students: ["Student Management", "Monitor student academic indicators."],
    earlyalerts: ["Early Warnings", "Identify students who may need support."],
    requests: ["Support Requests", "Manage student support requests."],
    appointmentAdmin: ["Appointment Management", "Review counselling appointments."],
    departments: ["Support Departments", "Explore university support services."],
    notifications: ["Notifications", "Stay updated with important information."],
    profile: ["My Profile", "View your profile information."],
    teacherStudents: ["Assigned Students", "View your assigned students."],
    teacherAttendance: ["Attendance Monitoring", "Monitor student attendance."],
    teacherPerformance: ["Academic Performance", "Track student academic progress."],
    teacherReferrals: ["Support Referrals", "Refer students to support departments."]
};

function showPage(page, clickedLink) {
    const target = document.getElementById(page);

    if (!target) return;

    currentPage = page;

    document.querySelectorAll(".page").forEach(section => {
        section.classList.remove("active");
    });

    target.classList.add("active");

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.remove("active");
    });

    if (clickedLink) {
        clickedLink.classList.add("active");
    } else {
        const matchingLink = document.querySelector(
            `.nav-link[data-page="${page}"]`
        );

        if (matchingLink) {
            matchingLink.classList.add("active");
        }
    }

    const title = pageTitles[page];

    if (title) {
        document.getElementById("pageTitle").textContent = title[0];
        document.getElementById("pageSubtitle").textContent = title[1];
    }

    renderPage(page);

    const sidebar = document.querySelector(".sidebar");
    if (sidebar) sidebar.classList.remove("open");
}

/* 9. PAGE RENDERING */

function renderPage(page) {
    switch (page) {
        case "overview":
            updateDashboard();
            break;

        case "academics":
            renderAcademics();
            break;

        case "report":
            populateDepartments();
            break;

        case "myrequests":
            renderMyRequests();
            break;

        case "appointments":
            renderMyAppointments();
            break;

        case "students":
            renderStudents();
            break;

        case "earlyalerts":
            renderAlerts();
            break;

        case "requests":
            renderAllRequests();
            break;

        case "appointmentAdmin":
            renderAllAppointments();
            break;

        case "departments":
            renderDepartments();
            break;

        case "notifications":
            renderNotifications();
            break;

        case "profile":
            renderProfile();
            break;

        case "teacherStudents":
            renderTeacherStudents();
            break;

        case "teacherAttendance":
            renderTeacherAttendance();
            break;

        case "teacherPerformance":
            renderTeacherPerformance();
            break;

        case "teacherReferrals":
            renderTeacherReferrals();
            break;
    }
}

/* 10. DASHBOARD STATISTICS */

function updateDashboard() {
    const statsGrid = document.getElementById("statsGrid");

    let cards = [];

    if (currentRole === "student") {
        const myRequests = requests.filter(
            r => r.studentId === CURRENT_STUDENT.id
        );

        const pending = myRequests.filter(
            r => r.status !== "Resolved"
        ).length;

        cards = [
            ["📋", myRequests.length, "My Requests", "Total submitted requests"],
            ["⏳", pending, "Pending Requests", "Awaiting resolution"],
            ["📅", appointments.filter(a => a.studentId === CURRENT_STUDENT.id).length, "Appointments", "Counselling requests"],
            ["⭐", "82%", "Average Marks", "Academic performance"]
        ];

        document.getElementById("chartTitle").textContent =
            "Academic Performance";

        document.getElementById("activityTitle").textContent =
            "My Recent Activity";

    } else if (currentRole === "teacher") {
        const highRisk = students.filter(
            s => getRisk(s) === "High"
        ).length;

        cards = [
            ["👨‍🎓", students.length, "Assigned Students", "Demo assigned student records"],
            ["⚠️", highRisk, "High Risk Indicators", "Students needing review"],
            ["📊", "73%", "Average Attendance", "Demo student average"],
            ["📨", teacherReferrals.length, "Referrals", "Submitted support referrals"]
        ];

        document.getElementById("chartTitle").textContent =
            "Student Academic Performance";

        document.getElementById("activityTitle").textContent =
            "Teacher Activity";

    } else {
        const pending = requests.filter(
            r => r.status !== "Resolved"
        ).length;

        const highRisk = students.filter(
            s => getRisk(s) === "High"
        ).length;

        const pendingAppointments = appointments.filter(
            a => a.status === "Pending"
        ).length;

        cards = [
            ["👨‍🎓", students.length, "Total Students", "Demo student records"],
            ["📋", requests.length, "Support Requests", "Total reported concerns"],
            ["⚠️", highRisk, "Early Warnings", "Students needing review"],
            ["📅", pendingAppointments, "Pending Appointments", "Awaiting appointment review"]
        ];

        document.getElementById("chartTitle").textContent =
            "University Support Requests";

        document.getElementById("activityTitle").textContent =
            "Recent University Activity";
    }

    statsGrid.innerHTML = cards.map(card => `
        <div class="stat-card">
            <div class="stat-icon">${card[0]}</div>
            <h2>${card[1]}</h2>
            <p>${card[2]}</p>
            <small>${card[3]}</small>
        </div>
    `).join("");

    renderChart();
    renderWellbeingSummary();
    renderRecentActivity();
    renderDashboardNotifications();
}

/* 11. DASHBOARD CHART */

function renderChart() {
    const canvas = document.getElementById("performanceChart");

    if (!canvas || typeof Chart === "undefined") return;

    if (performanceChart) {
        performanceChart.destroy();
    }

    let labels;
    let values;
    let label;

    if (currentRole === "student") {
        labels = subjects.map(s => s.subject);
        values = subjects.map(s => s.marks);
        label = "Subject Marks";

    } else if (currentRole === "teacher") {
        labels = students.map(s => s.name);
        values = students.map(s => s.marks);
        label = "Student Marks";

    } else {
        labels = ["Pending", "In Progress", "Resolved"];

        values = [
            requests.filter(r => r.status === "Pending").length,
            requests.filter(r => r.status === "In Progress").length,
            requests.filter(r => r.status === "Resolved").length
        ];

        label = "Support Requests";
    }

    performanceChart = new Chart(canvas, {
        type: currentRole === "university" ? "bar" : "line",

        data: {
            labels: labels,
            datasets: [{
                label: label,
                data: values,
                backgroundColor: "#e8752b",
                borderColor: "#e8752b",
                borderWidth: 2,
                tension: 0.35,
                fill: false,
                borderRadius: 6
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: true
                }
            },

            scales: {
                y: {
                    beginAtZero: true,
                    suggestedMax: 100
                }
            }
        }
    });
}

/* 12. WELLBEING SUMMARY */

function renderWellbeingSummary() {
    const box = document.getElementById("wellbeingSummary");

    if (currentRole === "student") {
        const mine = requests.filter(
            r => r.studentId === CURRENT_STUDENT.id
        );

        box.innerHTML = `
            <div class="summary-item">
                <p>My Support Requests</p>
                <h3>${mine.length}</h3>
            </div>
            <div class="summary-item">
                <p>Pending Requests</p>
                <h3>${mine.filter(r => r.status !== "Resolved").length}</h3>
            </div>
            <div class="summary-item">
                <p>Counselling Requests</p>
                <h3>${appointments.filter(a => a.studentId === CURRENT_STUDENT.id).length}</h3>
            </div>
        `;

    } else if (currentRole === "teacher") {
        box.innerHTML = `
            <div class="summary-item">
                <p>Students Requiring Review</p>
                <h3>${students.filter(s => getRisk(s) !== "Low").length}</h3>
            </div>
            <div class="summary-item">
                <p>High Risk Indicators</p>
                <h3>${students.filter(s => getRisk(s) === "High").length}</h3>
            </div>
            <div class="summary-item">
                <p>Submitted Referrals</p>
                <h3>${teacherReferrals.length}</h3>
            </div>
        `;

    } else {
        box.innerHTML = `
            <div class="summary-item">
                <p>Pending Support Requests</p>
                <h3>${requests.filter(r => r.status === "Pending").length}</h3>
            </div>
            <div class="summary-item">
                <p>Requests In Progress</p>
                <h3>${requests.filter(r => r.status === "In Progress").length}</h3>
            </div>
            <div class="summary-item">
                <p>Pending Appointments</p>
                <h3>${appointments.filter(a => a.status === "Pending").length}</h3>
            </div>
        `;
    }
}

/* 13. RECENT ACTIVITY */

function renderRecentActivity() {
    const box = document.getElementById("recentActivity");

    let items = [];

    if (currentRole === "student") {
        items = requests.filter(
            r => r.studentId === CURRENT_STUDENT.id
        );

    } else if (currentRole === "teacher") {
        items = teacherReferrals;

    } else {
        items = requests;
    }

    if (items.length === 0) {
        box.innerHTML = "<p>No recent activity available.</p>";
        return;
    }

    box.innerHTML = items.slice(-4).reverse().map(item => `
        <div class="notification-card">
            <h4>${item.title || item.reason || "Support Activity"}</h4>
            <p>${item.studentName || "Student"} · ${item.status || "Submitted"}</p>
        </div>
    `).join("");
}

/* 14. DASHBOARD NOTIFICATIONS */

function renderDashboardNotifications() {
    const box = document.getElementById("dashboardNotifications");

    box.innerHTML = `
        <div class="notification-card">
            <h4>Welcome to EduAlert</h4>
            <p>Use the portal to access university support services.</p>
        </div>
        <div class="notification-card">
            <h4>Student Support</h4>
            <p>Report your concerns to the appropriate department.</p>
        </div>
        <div class="notification-card">
            <h4>Early Intervention</h4>
            <p>Timely support can help students overcome difficulties.</p>
        </div>
    `;
}

/* 15. ACADEMICS */

function renderAcademics() {
    const stats = document.getElementById("academicStats");

    stats.innerHTML = `
        <div class="stat-card">
            <div class="stat-icon">⭐</div>
            <h2>82%</h2>
            <p>Average Marks</p>
            <small>Academic performance</small>
        </div>
        <div class="stat-card">
            <div class="stat-icon">📚</div>
            <h2>5</h2>
            <p>Subjects</p>
            <small>Current semester</small>
        </div>
        <div class="stat-card">
            <div class="stat-icon">🏆</div>
            <h2>A</h2>
            <p>Overall Grade</p>
            <small>Current result</small>
        </div>
        <div class="stat-card">
            <div class="stat-icon">📅</div>
            <h2>85%</h2>
            <p>Attendance</p>
            <small>Current semester</small>
        </div>
    `;

    document.getElementById("subjectTable").innerHTML =
        subjects.map(s => `
            <tr>
                <td>${s.subject}</td>
                <td>${s.faculty}</td>
                <td>${s.marks}%</td>
                <td>${getGrade(s.marks)}</td>
                <td>${statusBadge("Resolved")}</td>
            </tr>
        `).join("");
}

/* 16. DEPARTMENT DROPDOWN */

function populateDepartments() {
    const select = document.getElementById("departmentSelect");

    select.innerHTML = `
        <option value="">Select Department</option>
        ${departments.map(d => `<option value="${d}">${d}</option>`).join("")}
    `;
}

/* 17. STUDENT REPORT FORM */

document.getElementById("reportForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const title = document.getElementById("problemTitle").value.trim();
    const description = document.getElementById("problemDescription").value.trim();

    if (!title || !description) {
        alert("Please complete all required fields.");
        return;
    }

    const newRequest = {
        id: "EA" + Date.now().toString().slice(-6),
        studentId: CURRENT_STUDENT.id,
        studentName: document.getElementById("reportName").value.trim(),
        department: document.getElementById("departmentSelect").value,
        category: document.getElementById("problemCategory").value,
        title: title,
        description: description,
        priority: document.getElementById("problemPriority").value,
        status: "Pending",
        date: new Date().toISOString().slice(0, 10)
    };

    requests.push(newRequest);

    saveData("edualert_requests", requests);

    alert("Your support request has been submitted successfully!");

    this.reset();

    document.getElementById("reportName").value = CURRENT_STUDENT.name;
    document.getElementById("reportStudentId").value = CURRENT_STUDENT.id;

    updateDashboard();
    showPage("myrequests");
});

/* 18. STUDENT REQUEST TABLE */

function renderMyRequests() {
    const mine = requests.filter(
        r => r.studentId === CURRENT_STUDENT.id
    );

    const table = document.getElementById("myRequestTable");

    if (mine.length === 0) {
        table.innerHTML = emptyRow(6, "You have not submitted any requests yet.");
        return;
    }

    table.innerHTML = mine.map(r => `
        <tr>
            <td>${r.id}</td>
            <td>${r.title}</td>
            <td>${r.department}</td>
            <td>${formatDate(r.date)}</td>
            <td>${r.priority}</td>
            <td>${statusBadge(r.status)}</td>
        </tr>
    `).join("");
}

/* 19. UNIVERSITY STUDENT TABLE */

function renderStudents() {
    const search = document.getElementById("studentSearch").value.toLowerCase();

    const filtered = students.filter(s =>
        s.name.toLowerCase().includes(search) ||
        s.id.toLowerCase().includes(search) ||
        s.dept.toLowerCase().includes(search)
    );

    const table = document.getElementById("studentTable");

    if (filtered.length === 0) {
        table.innerHTML = emptyRow(7, "No students found.");
        return;
    }

    table.innerHTML = filtered.map(s => {
        const count = requests.filter(
            r => r.studentId === s.id
        ).length;

        return `
            <tr>
                <td>${s.name}</td>
                <td>${s.id}</td>
                <td>${s.dept}</td>
                <td>${s.attendance}%</td>
                <td>${s.marks}%</td>
                <td>${count}</td>
                <td>${riskBadge(getRisk(s))}</td>
            </tr>
        `;
    }).join("");
}

/* 20. EARLY WARNING TABLE */

function renderAlerts() {
    const flagged = students.filter(
        s => getRisk(s) !== "Low"
    );

    const table = document.getElementById("alertTable");

    if (flagged.length === 0) {
        table.innerHTML = emptyRow(7, "No warning indicators currently.");
        return;
    }

    table.innerHTML = flagged.map(s => {
        const count = requests.filter(
            r => r.studentId === s.id
        ).length;

        let reason = [];

        if (s.attendance < 75) reason.push("Low attendance");
        if (s.marks < 60) reason.push("Academic performance");

        if (count >= 2) reason.push("Repeated support requests");

        return `
            <tr>
                <td>${s.name}</td>
                <td>${s.attendance}%</td>
                <td>${s.marks}%</td>
                <td>${count}</td>
                <td>${reason.join(", ") || "Review suggested"}</td>
                <td>${riskBadge(getRisk(s))}</td>
                <td>
                    <button class="primary-button"
                        onclick="showPage('requests')">
                        Review
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}

/* 21. UNIVERSITY REQUEST MANAGEMENT */

function renderAllRequests() {
    const table = document.getElementById("allRequestTable");

    if (requests.length === 0) {
        table.innerHTML = emptyRow(7, "No support requests available.");
        return;
    }

    table.innerHTML = requests.map(r => `
        <tr>
            <td>${r.id}</td>
            <td>${r.studentName}</td>
            <td>${r.title}</td>
            <td>${r.department}</td>
            <td>${r.priority}</td>
            <td>${statusBadge(r.status)}</td>
            <td>
                <select onchange="updateRequestStatus('${r.id}', this.value)">
                    <option ${r.status === "Pending" ? "selected" : ""}>Pending</option>
                    <option ${r.status === "In Progress" ? "selected" : ""}>In Progress</option>
                    <option ${r.status === "Resolved" ? "selected" : ""}>Resolved</option>
                </select>
            </td>
        </tr>
    `).join("");
}

function updateRequestStatus(id, status) {
    requests = requests.map(r =>
        r.id === id ? { ...r, status: status } : r
    );

    saveData("edualert_requests", requests);

    renderAllRequests();
    updateDashboard();

    alert("Request status updated successfully.");
}

/* 22. COUNSELLING APPOINTMENT FORM */

document.getElementById("appointmentForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const reason = document.getElementById("appointmentReason").value;
    const date = document.getElementById("appointmentDate").value;

    if (!reason || !date) {
        alert("Please select a reason and date.");
        return;
    }

    if (date < new Date().toISOString().slice(0, 10)) {
        alert("Please select a future date.");
        return;
    }

    const appointment = {
        id: "AP" + Date.now().toString().slice(-6),
        studentId: CURRENT_STUDENT.id,
        studentName: CURRENT_STUDENT.name,
        reason: reason,
        date: date,
        note: document.getElementById("appointmentNote").value,
        status: "Pending"
    };

    appointments.push(appointment);

    saveData("edualert_appointments", appointments);

    alert("Your counselling appointment request has been submitted.");

    this.reset();

    renderMyAppointments();
    updateDashboard();
});

/* 23. STUDENT APPOINTMENTS */

function renderMyAppointments() {
    const mine = appointments.filter(
        a => a.studentId === CURRENT_STUDENT.id
    );

    const table = document.getElementById("myAppointmentTable");

    if (mine.length === 0) {
        table.innerHTML = emptyRow(4, "No appointment requests yet.");
        return;
    }

    table.innerHTML = mine.map(a => `
        <tr>
            <td>${a.id}</td>
            <td>${a.reason}</td>
            <td>${formatDate(a.date)}</td>
            <td>${statusBadge(a.status)}</td>
        </tr>
    `).join("");
}

/* 24. UNIVERSITY APPOINTMENT MANAGEMENT */

function renderAllAppointments() {
    const table = document.getElementById("allAppointmentTable");

    if (appointments.length === 0) {
        table.innerHTML = emptyRow(6, "No appointment requests available.");
        return;
    }

    table.innerHTML = appointments.map(a => `
        <tr>
            <td>${a.id}</td>
            <td>${a.studentName}</td>
            <td>${a.reason}</td>
            <td>${formatDate(a.date)}</td>
            <td>${statusBadge(a.status)}</td>
            <td>
                <select onchange="updateAppointmentStatus('${a.id}', this.value)">
                    <option ${a.status === "Pending" ? "selected" : ""}>Pending</option>
                    <option ${a.status === "Approved" ? "selected" : ""}>Approved</option>
                    <option ${a.status === "Completed" ? "selected" : ""}>Completed</option>
                </select>
            </td>
        </tr>
    `).join("");
}

function updateAppointmentStatus(id, status) {
    appointments = appointments.map(a =>
        a.id === id ? { ...a, status: status } : a
    );

    saveData("edualert_appointments", appointments);

    renderAllAppointments();
    updateDashboard();

    alert("Appointment status updated.");
}

/* 25. DEPARTMENTS PAGE */

function renderDepartments() {
    const descriptions = [
        "Help with academic difficulties and subject guidance.",
        "Emotional wellbeing and counselling support.",
        "Career planning, internships and placement guidance.",
        "Scholarships and financial assistance.",
        "Medical assistance and health-related support.",
        "Hostel facilities and accommodation concerns.",
        "Bus facilities and transport-related issues.",
        "Library access, books and study resources.",
        "Technical issues and digital services.",
        "Classrooms, buildings and campus facilities.",
        "Student safety and anti-ragging support.",
        "General administration and grievance support."
    ];

    const icons = [
        "📚", "💙", "🎯", "💰", "🏥", "🏠",
        "🚌", "📖", "💻", "🏢", "🛡️", "📋"
    ];

    document.getElementById("departmentGrid").innerHTML =
        departments.map((department, index) => `
            <div class="department-card">
                <div class="stat-icon">${icons[index]}</div>
                <h3>${department}</h3>
                <p>${descriptions[index]}</p>
            </div>
        `).join("");
}

/* 26. TEACHER - ASSIGNED STUDENTS */

function renderTeacherStudents() {
    const table = document.getElementById("teacherStudentTable");

    table.innerHTML = students.map(s => `
        <tr>
            <td>${s.name}</td>
            <td>${s.id}</td>
            <td>${s.dept}</td>
            <td>${s.attendance}%</td>
            <td>${s.marks}%</td>
            <td>${riskBadge(getRisk(s))}</td>
        </tr>
    `).join("");
}

/* 27. TEACHER - ATTENDANCE */

function renderTeacherAttendance() {
    const table = document.getElementById("teacherAttendanceTable");

    table.innerHTML = students.map(s => {
        let indicator = "Good";

        if (s.attendance < 60) {
            indicator = "Critical";
        } else if (s.attendance < 75) {
            indicator = "Needs Review";
        }

        return `
            <tr>
                <td>${s.name}</td>
                <td>${s.id}</td>
                <td>${s.attendance}%</td>
                <td>${riskBadge(indicator === "Good" ? "Low" : indicator === "Critical" ? "High" : "Medium")}</td>
            </tr>
        `;
    }).join("");
}

/* 28. TEACHER - PERFORMANCE */

function renderTeacherPerformance() {
    const table = document.getElementById("teacherPerformanceTable");

    table.innerHTML = students.map(s => {
        let performance = "Good";

        if (s.marks < 40) {
            performance = "Needs Support";
        } else if (s.marks < 60) {
            performance = "Needs Improvement";
        }

        return `
            <tr>
                <td>${s.name}</td>
                <td>${s.id}</td>
                <td>${s.marks}%</td>
                <td>${performance}</td>
            </tr>
        `;
    }).join("");
}

/* 29. TEACHER REFERRAL DROPDOWNS */

function renderTeacherReferrals() {
    const studentSelect = document.getElementById("referralStudent");
    const departmentSelect = document.getElementById("referralDepartment");

    studentSelect.innerHTML = `
        <option value="">Select Student</option>
        ${students.map(s => `
            <option value="${s.id}">${s.name} (${s.id})</option>
        `).join("")}
    `;

    departmentSelect.innerHTML = `
        <option value="">Select Department</option>
        ${departments.map(d => `
            <option value="${d}">${d}</option>
        `).join("")}
    `;

    const table = document.getElementById("teacherReferralTable");

    if (teacherReferrals.length === 0) {
        table.innerHTML = emptyRow(5, "No referrals submitted yet.");
        return;
    }

    table.innerHTML = teacherReferrals.map(r => `
        <tr>
            <td>${r.id}</td>
            <td>${r.studentName}</td>
            <td>${r.department}</td>
            <td>${r.reason}</td>
            <td>${statusBadge(r.status)}</td>
        </tr>
    `).join("");
}

/* 30. TEACHER REFERRAL FORM */

document.getElementById("teacherReferralForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const studentId = document.getElementById("referralStudent").value;
    const department = document.getElementById("referralDepartment").value;
    const reason = document.getElementById("referralReason").value.trim();

    const student = getStudent(studentId);

    if (!student || !department || !reason) {
        alert("Please complete all referral details.");
        return;
    }

    const referral = {
        id: "RF" + Date.now().toString().slice(-6),
        studentId: student.id,
        studentName: student.name,
        department: department,
        reason: reason,
        status: "Pending",
        date: new Date().toISOString().slice(0, 10)
    };

    teacherReferrals.push(referral);

    saveData("edualert_teacher_referrals", teacherReferrals);

    alert("Student referral submitted successfully!");

    this.reset();

    renderTeacherReferrals();
    updateDashboard();
});

/* 31. NOTIFICATIONS */

function renderNotifications() {
    const notifications = [
        {
            title: "Welcome to EduAlert",
            message: "Welcome to the Student Support System."
        },
        {
            title: "Counselling Support",
            message: "Students can submit counselling appointment requests through the portal."
        },
        {
            title: "Academic Support",
            message: "Students who need academic guidance can contact Academic Support."
        },
        {
            title: "Student Wellbeing",
            message: "Early support can help students manage academic and personal concerns."
        }
    ];

    document.getElementById("notificationList").innerHTML =
        notifications.map(n => `
            <div class="notification-card">
                <h4>${n.title}</h4>
                <p>${n.message}</p>
            </div>
        `).join("");
}

/* 32. PROFILE */

function renderProfile() {
    let name = CURRENT_STUDENT.name;
    let role = "Student";
    let avatar = "ST";

    if (currentRole === "teacher") {
        name = "Dr. Teacher";
        role = "Teacher";
        avatar = "TR";
    }

    if (currentRole === "university") {
        name = "University Admin";
        role = "University Administrator";
        avatar = "UA";
    }

    document.getElementById("profileName").textContent = name;
    document.getElementById("profileRole").textContent = role;
    document.getElementById("profileAvatar").textContent = avatar;
}

/* 33. MOBILE SIDEBAR */

function toggleSidebar() {
    document.querySelector(".sidebar").classList.toggle("open");
}

/* 34. INITIAL PAGE SETUP */

document.addEventListener("DOMContentLoaded", function() {
    document.getElementById("reportName").value = CURRENT_STUDENT.name;
    document.getElementById("reportStudentId").value = CURRENT_STUDENT.id;

    populateDepartments();

    switchRole();

    renderDepartments();
    renderNotifications();
    renderAcademics();
});