const {
    Student,
    Department,
    SupportRequest,
    Appointment,
    EarlyWarning,
    Intervention,
    TeacherReferral
} = require("../models");

const REQUEST_STATUSES = ["Pending", "In Progress", "Resolved"];
const ACTIVE_WARNING_STATUSES = ["Active", "Acknowledged"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const DEPARTMENT_SORT_FIELDS = [
    "departmentId",
    "name",
    "totalRequests",
    "pendingRequests",
    "inProgressRequests",
    "resolvedRequests"
];
const SORT_ORDERS = ["asc", "desc"];

const createHttpError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const parsePositiveIntParam = (value, paramName, min, max) => {
    if (value === undefined) {
        return null;
    }
    if (typeof value !== "string" || !/^\d+$/.test(value.trim())) {
        throw createHttpError(`Query parameter '${paramName}' must be a positive integer.`, 400);
    }
    const parsed = Number.parseInt(value.trim(), 10);
    if (parsed < min || parsed > max) {
        throw createHttpError(`Query parameter '${paramName}' must be between ${min} and ${max}.`, 400);
    }
    return parsed;
};

const validateEnumParam = (value, paramName, allowedValues, defaultValue) => {
    if (value === undefined) {
        return defaultValue;
    }
    if (typeof value !== "string" || !allowedValues.includes(value)) {
        throw createHttpError(
            `Query parameter '${paramName}' must be one of: ${allowedValues.join(", ")}.`,
            400
        );
    }
    return value;
};

/**
 * GET /api/v1/admin/dashboard
 * Returns university-wide summary metrics, request status distribution,
 * monthly request trends based on actual createdAt dates, and recent activity.
 */
const getDashboard = async (req, res, next) => {
    try {
        const months = parsePositiveIntParam(req.query.months, "months", 1, 60);
        const activityLimit = parsePositiveIntParam(req.query.activityLimit, "activityLimit", 1, 50) ?? 10;

        const trendMatch = { createdAt: { $type: "date" } };
        if (months !== null) {
            const now = new Date();
            const startDate = new Date(
                Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1)
            );
            trendMatch.createdAt = { $gte: startDate };
        }

        const [
            totalStudents,
            earlyWarningsCount,
            pendingAppointments,
            statusCountsAgg,
            monthlyTrendsAgg,
            recentRequests,
            recentAppointments,
            recentWarnings,
            recentReferrals,
            recentInterventions
        ] = await Promise.all([
            Student.countDocuments(),
            EarlyWarning.countDocuments({ status: { $in: ACTIVE_WARNING_STATUSES } }),
            Appointment.countDocuments({ status: "Pending" }),
            SupportRequest.aggregate([
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 }
                    }
                }
            ]),
            SupportRequest.aggregate([
                { $match: trendMatch },
                {
                    $group: {
                        _id: {
                            year: { $year: "$createdAt" },
                            month: { $month: "$createdAt" }
                        },
                        total: { $sum: 1 },
                        pending: {
                            $sum: { $cond: [{ $eq: ["$status", "Pending"] }, 1, 0] }
                        },
                        inProgress: {
                            $sum: { $cond: [{ $eq: ["$status", "In Progress"] }, 1, 0] }
                        },
                        resolved: {
                            $sum: { $cond: [{ $eq: ["$status", "Resolved"] }, 1, 0] }
                        }
                    }
                },
                { $sort: { "_id.year": 1, "_id.month": 1 } }
            ]),
            SupportRequest.find(
                {},
                {
                    requestId: 1,
                    studentId: 1,
                    studentName: 1,
                    departmentId: 1,
                    title: 1,
                    status: 1,
                    priority: 1,
                    createdAt: 1
                }
            )
                .sort({ createdAt: -1 })
                .limit(activityLimit)
                .lean(),
            Appointment.find(
                {},
                {
                    appointmentId: 1,
                    studentId: 1,
                    studentName: 1,
                    reason: 1,
                    status: 1,
                    preferredDate: 1,
                    createdAt: 1
                }
            )
                .sort({ createdAt: -1 })
                .limit(activityLimit)
                .lean(),
            EarlyWarning.find(
                {},
                {
                    warningId: 1,
                    studentId: 1,
                    departmentId: 1,
                    riskLevel: 1,
                    reasons: 1,
                    status: 1,
                    createdAt: 1
                }
            )
                .sort({ createdAt: -1 })
                .limit(activityLimit)
                .lean(),
            TeacherReferral.find(
                {},
                {
                    referralId: 1,
                    studentId: 1,
                    studentName: 1,
                    teacherName: 1,
                    departmentId: 1,
                    reason: 1,
                    status: 1,
                    createdAt: 1
                }
            )
                .sort({ createdAt: -1 })
                .limit(activityLimit)
                .lean(),
            Intervention.find(
                {},
                {
                    interventionId: 1,
                    warningId: 1,
                    studentId: 1,
                    departmentId: 1,
                    actionTaken: 1,
                    assignedTo: 1,
                    createdAt: 1
                }
            )
                .sort({ createdAt: -1 })
                .limit(activityLimit)
                .lean()
        ]);

        const statusCountMap = new Map();
        let totalRequests = 0;
        for (const item of statusCountsAgg) {
            statusCountMap.set(item._id, item.count);
            totalRequests += item.count;
        }

        const pendingRequests = statusCountMap.get("Pending") || 0;
        const inProgressRequests = statusCountMap.get("In Progress") || 0;
        const resolvedRequests = statusCountMap.get("Resolved") || 0;

        const requestStatusDistribution = REQUEST_STATUSES.map(status => {
            const count = statusCountMap.get(status) || 0;
            const percentage = totalRequests > 0
                ? Number(((count / totalRequests) * 100).toFixed(2))
                : 0;
            return { status, count, percentage };
        });

        const monthlyRequestTrends = monthlyTrendsAgg.map(item => {
            const { year, month } = item._id;
            const paddedMonth = String(month).padStart(2, "0");
            return {
                year,
                month,
                monthKey: `${year}-${paddedMonth}`,
                label: `${MONTH_NAMES[month - 1]} ${year}`,
                total: item.total,
                pending: item.pending,
                inProgress: item.inProgress,
                resolved: item.resolved
            };
        });

        const recentActivity = [
            ...recentRequests.map(doc => ({
                id: doc.requestId || String(doc._id),
                type: "support_request",
                title: doc.title,
                studentId: doc.studentId || null,
                studentName: doc.studentName || null,
                departmentId: doc.departmentId || null,
                status: doc.status || null,
                priority: doc.priority || null,
                createdAt: doc.createdAt
            })),
            ...recentAppointments.map(doc => ({
                id: doc.appointmentId || String(doc._id),
                type: "appointment",
                title: doc.reason,
                studentId: doc.studentId || null,
                studentName: doc.studentName || null,
                departmentId: null,
                status: doc.status || null,
                createdAt: doc.createdAt
            })),
            ...recentWarnings.map(doc => ({
                id: doc.warningId || String(doc._id),
                type: "early_warning",
                title: doc.reasons && doc.reasons.length > 0
                    ? doc.reasons[0]
                    : `${doc.riskLevel} Risk Early Warning`,
                studentId: doc.studentId || null,
                studentName: null,
                departmentId: doc.departmentId || null,
                status: doc.status || null,
                riskLevel: doc.riskLevel || null,
                createdAt: doc.createdAt
            })),
            ...recentReferrals.map(doc => ({
                id: doc.referralId || String(doc._id),
                type: "teacher_referral",
                title: doc.reason,
                studentId: doc.studentId || null,
                studentName: doc.studentName || null,
                departmentId: doc.departmentId || null,
                status: doc.status || null,
                teacherName: doc.teacherName || null,
                createdAt: doc.createdAt
            })),
            ...recentInterventions.map(doc => ({
                id: doc.interventionId || String(doc._id),
                type: "intervention",
                title: doc.actionTaken,
                studentId: doc.studentId || null,
                studentName: null,
                departmentId: doc.departmentId || null,
                status: "Recorded",
                assignedTo: doc.assignedTo || null,
                createdAt: doc.createdAt
            }))
        ]
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, activityLimit);

        return res.status(200).json({
            status: "success",
            data: {
                totalStudents,
                totalRequests,
                earlyWarningsCount,
                pendingAppointments,
                pendingRequests,
                inProgressRequests,
                resolvedRequests,
                requestStatusDistribution,
                monthlyRequestTrends,
                recentActivity
            }
        });
    } catch (error) {
        return next(error);
    }
};

/**
 * GET /api/v1/admin/departments
 * Returns all departments along with total, pending, in-progress, and resolved request counts.
 */
const getDepartments = async (req, res, next) => {
    try {
        const sortBy = validateEnumParam(req.query.sortBy, "sortBy", DEPARTMENT_SORT_FIELDS, "name");
        const order = validateEnumParam(req.query.order, "order", SORT_ORDERS, "asc");

        const [departments, requestCountsAgg] = await Promise.all([
            Department.find(
                {},
                {
                    _id: 0,
                    departmentId: 1,
                    name: 1,
                    description: 1,
                    icon: 1
                }
            ).lean(),
            SupportRequest.aggregate([
                {
                    $group: {
                        _id: {
                            departmentId: "$departmentId",
                            status: "$status"
                        },
                        count: { $sum: 1 }
                    }
                }
            ])
        ]);

        const countsByDepartment = new Map();
        for (const row of requestCountsAgg) {
            const deptId = row._id.departmentId;
            const status = row._id.status;
            if (!countsByDepartment.has(deptId)) {
                countsByDepartment.set(deptId, {
                    totalRequests: 0,
                    pendingRequests: 0,
                    inProgressRequests: 0,
                    resolvedRequests: 0
                });
            }
            const entry = countsByDepartment.get(deptId);
            entry.totalRequests += row.count;
            if (status === "Pending") {
                entry.pendingRequests += row.count;
            } else if (status === "In Progress") {
                entry.inProgressRequests += row.count;
            } else if (status === "Resolved") {
                entry.resolvedRequests += row.count;
            }
        }

        const direction = order === "desc" ? -1 : 1;
        const departmentStats = departments
            .map(dept => {
                const counts = countsByDepartment.get(dept.departmentId) || {
                    totalRequests: 0,
                    pendingRequests: 0,
                    inProgressRequests: 0,
                    resolvedRequests: 0
                };
                return {
                    departmentId: dept.departmentId,
                    name: dept.name,
                    description: dept.description,
                    icon: dept.icon,
                    totalRequests: counts.totalRequests,
                    pendingRequests: counts.pendingRequests,
                    inProgressRequests: counts.inProgressRequests,
                    resolvedRequests: counts.resolvedRequests
                };
            })
            .sort((a, b) => {
                const valA = a[sortBy];
                const valB = b[sortBy];
                if (typeof valA === "number" && typeof valB === "number") {
                    return (valA - valB) * direction;
                }
                return String(valA).localeCompare(String(valB)) * direction;
            });

        return res.status(200).json({
            status: "success",
            data: {
                totalDepartments: departmentStats.length,
                departments: departmentStats
            }
        });
    } catch (error) {
        return next(error);
    }
};

module.exports = {
    getDashboard,
    getDepartments
};
