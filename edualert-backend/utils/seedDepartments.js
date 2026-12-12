require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Department = require("../models/Department");

const DEPARTMENTS = [
    {
        departmentId: "DEPT-ADM",
        name: "Admissions Office",
        description: "Handles student admissions, onboarding documentation verification, and enrollment eligibility checks.",
        icon: "🎓"
    },
    {
        departmentId: "DEPT-REG",
        name: "Registrar & Academic Records",
        description: "Maintains official transcripts, course registration, credit transfers, and academic standing records.",
        icon: "🗂️"
    },
    {
        departmentId: "DEPT-EXM",
        name: "Examination Cell",
        description: "Oversees exam scheduling, attendance eligibility for finals, revaluation requests, and grade publication.",
        icon: "📝"
    },
    {
        departmentId: "DEPT-FIN",
        name: "Finance & Accounts",
        description: "Manages tuition billing, fee installments, dues clearance, and financial hold resolution.",
        icon: "💳"
    },
    {
        departmentId: "DEPT-SCH",
        name: "Scholarships & Financial Aid",
        description: "Administers merit scholarships, need-based bursaries, emergency grants, and financial aid compliance.",
        icon: "💰"
    },
    {
        departmentId: "DEPT-ADV",
        name: "Academic Advising & Mentoring",
        description: "Provides faculty mentoring, study plan restructuring, course load advising, and academic recovery plans.",
        icon: "📚"
    },
    {
        departmentId: "DEPT-CWC",
        name: "Counseling & Wellness Center",
        description: "Offers confidential psychological counseling, stress management, crisis support, and student wellness outreach.",
        icon: "💙"
    },
    {
        departmentId: "DEPT-SAG",
        name: "Student Affairs & Grievance Redressal",
        description: "Resolves student grievances, campus conduct matters, accessibility accommodations, and peer mediation.",
        icon: "🛡️"
    },
    {
        departmentId: "DEPT-TPC",
        name: "Training & Placement Cell",
        description: "Coordinates career readiness programs, internship tracking, technical bootcamps, and placement eligibility.",
        icon: "🎯"
    },
    {
        departmentId: "DEPT-LIB",
        name: "Library & Digital Resources",
        description: "Manages academic library access, digital journal subscriptions, overdue clearance, and research support.",
        icon: "📖"
    },
    {
        departmentId: "DEPT-ITL",
        name: "IT & Learning Management Systems",
        description: "Supports campus network access, LMS portal availability, student credentials, and digital coursework tools.",
        icon: "💻"
    },
    {
        departmentId: "DEPT-HTF",
        name: "Hostel, Transport & Campus Facilities",
        description: "Oversees residential hostels, campus shuttle transport, mess facilities, and student accommodation welfare.",
        icon: "🏢"
    }
];

/**
 * Idempotently seeds the 12 official EduAlert departments using stable departmentIds.
 * Safe to run repeatedly without creating duplicate records.
 */
const seedDepartments = async () => {
    const operations = DEPARTMENTS.map(dept => ({
        updateOne: {
            filter: { departmentId: dept.departmentId },
            update: {
                $set: {
                    name: dept.name,
                    icon: dept.icon
                },
                $setOnInsert: {
                    departmentId: dept.departmentId,
                    description: dept.description
                }
            },
            upsert: true
        }
    }));

    const result = await Department.bulkWrite(operations, { ordered: true });
    return {
        total: DEPARTMENTS.length,
        upsertedCount: result.upsertedCount || 0,
        modifiedCount: result.modifiedCount || 0,
        matchedCount: result.matchedCount || 0
    };
};

const runSeeder = async () => {
    try {
        await connectDB();
        const summary = await seedDepartments();
        console.log(
            `Department seeding complete: ${summary.total} processed ` +
            `(${summary.upsertedCount} inserted, ${summary.modifiedCount} updated, ${summary.matchedCount} matched).`
        );
    } catch (error) {
        console.error("Department seeding failed:", error.message);
        process.exitCode = 1;
    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.connection.close();
        }
    }
};

if (require.main === module) {
    runSeeder();
}

module.exports = {
    DEPARTMENTS,
    seedDepartments
};
