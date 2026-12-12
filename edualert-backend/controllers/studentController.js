const mongoose = require("mongoose");
const {
    Student,
    Department,
    SupportRequest,
    Appointment,
    TeacherReferral,
    EarlyWarning,
    Intervention
} = require("../models");
const { syncStudentDeclineAlerts } = require("../services/declineAlertService");

const VALID_RISK_LEVELS = ["Low", "Medium", "High"];
const STUDENT_ID_PATTERN = /^[A-Za-z0-9_-]{2,40}$/;
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

const UPDATABLE_FIELDS = [
    "studentId",
    "name",
    "email",
    "course",
    "semester",
    "departmentId",
    "attendancePercentage",
    "marksPercentage",
    "cgpa"
];

const createHttpError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Computes student risk level consistently:
 * - High: attendancePercentage < 60 or marksPercentage < 40
 * - Medium: attendancePercentage < 75 or marksPercentage < 60
 * - Low: otherwise
 */
const calculateRiskLevel = (attendancePercentage, marksPercentage) => {
    const hasAttendance = typeof attendancePercentage === "number" && Number.isFinite(attendancePercentage);
    const hasMarks = typeof marksPercentage === "number" && Number.isFinite(marksPercentage);

    if ((hasAttendance && attendancePercentage < 60) || (hasMarks && marksPercentage < 40)) {
        return "High";
    }
    if ((hasAttendance && attendancePercentage < 75) || (hasMarks && marksPercentage < 60)) {
        return "Medium";
    }
    return "Low";
};

const parsePositiveIntParam = (value, paramName, defaultValue, min, max) => {
    if (value === undefined) {
        return defaultValue;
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

const normalizeRiskLevelParam = (value) => {
    if (value === undefined || value === "") {
        return null;
    }
    if (typeof value !== "string") {
        throw createHttpError(
            `Query parameter 'riskLevel' must be one of: ${VALID_RISK_LEVELS.join(", ")}.`,
            400
        );
    }
    const normalized = value.trim().toLowerCase();
    const matched = VALID_RISK_LEVELS.find(level => level.toLowerCase() === normalized);
    if (!matched) {
        throw createHttpError(
            `Query parameter 'riskLevel' must be one of: ${VALID_RISK_LEVELS.join(", ")}.`,
            400
        );
    }
    return matched;
};

const parseNumericInput = (value, fieldName, { integer = false, min, max }) => {
    if (typeof value === "boolean" || value === null || Array.isArray(value) || typeof value === "object") {
        throw createHttpError(`Field '${fieldName}' must be a valid number.`, 400);
    }
    if (typeof value === "string" && value.trim() === "") {
        throw createHttpError(`Field '${fieldName}' must be a valid number.`, 400);
    }
    const num = Number(value);
    if (!Number.isFinite(num)) {
        throw createHttpError(`Field '${fieldName}' must be a valid number.`, 400);
    }
    if (integer && !Number.isInteger(num)) {
        throw createHttpError(`Field '${fieldName}' must be an integer.`, 400);
    }
    if (min !== undefined && num < min) {
        throw createHttpError(`Field '${fieldName}' must be at least ${min}.`, 400);
    }
    if (max !== undefined && num > max) {
        throw createHttpError(`Field '${fieldName}' cannot exceed ${max}.`, 400);
    }
    return num;
};

const parseStringInput = (value, fieldName) => {
    if (typeof value !== "string" || value.trim() === "") {
        throw createHttpError(`Field '${fieldName}' must be a non-empty string.`, 400);
    }
    return value.trim();
};

const validateStudentPayload = (body, { isUpdate = false } = {}) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw createHttpError("Request body must be a JSON object.", 400);
    }

    const sanitized = {};

    if (!isUpdate || body.studentId !== undefined) {
        if (body.studentId === undefined) {
            throw createHttpError("Field 'studentId' is required.", 400);
        }
        const studentId = parseStringInput(body.studentId, "studentId").toUpperCase();
        if (!STUDENT_ID_PATTERN.test(studentId)) {
            throw createHttpError(
                "Field 'studentId' must be 2-40 characters using letters, numbers, hyphens, or underscores.",
                400
            );
        }
        sanitized.studentId = studentId;
    }

    if (!isUpdate || body.name !== undefined) {
        if (body.name === undefined) {
            throw createHttpError("Field 'name' is required.", 400);
        }
        sanitized.name = parseStringInput(body.name, "name");
    }

    if (!isUpdate || body.email !== undefined) {
        if (body.email === undefined) {
            throw createHttpError("Field 'email' is required.", 400);
        }
        sanitized.email = parseStringInput(body.email, "email").toLowerCase();
    }

    if (!isUpdate || body.course !== undefined) {
        if (body.course === undefined) {
            throw createHttpError("Field 'course' is required.", 400);
        }
        sanitized.course = parseStringInput(body.course, "course");
    }

    if (!isUpdate || body.semester !== undefined) {
        if (body.semester === undefined) {
            throw createHttpError("Field 'semester' is required.", 400);
        }
        sanitized.semester = parseNumericInput(body.semester, "semester", {
            integer: true,
            min: 1,
            max: 12
        });
    }

    if (!isUpdate || body.departmentId !== undefined) {
        if (body.departmentId === undefined) {
            throw createHttpError("Field 'departmentId' is required.", 400);
        }
        sanitized.departmentId = parseStringInput(body.departmentId, "departmentId").toUpperCase();
    }

    if (body.attendancePercentage !== undefined) {
        sanitized.attendancePercentage = parseNumericInput(
            body.attendancePercentage,
            "attendancePercentage",
            { min: 0, max: 100 }
        );
    } else if (!isUpdate) {
        sanitized.attendancePercentage = 100;
    }

    if (body.marksPercentage !== undefined) {
        sanitized.marksPercentage = parseNumericInput(
            body.marksPercentage,
            "marksPercentage",
            { min: 0, max: 100 }
        );
    } else if (!isUpdate) {
        sanitized.marksPercentage = 0;
    }

    if (body.cgpa !== undefined && body.cgpa !== null && body.cgpa !== "") {
        sanitized.cgpa = parseNumericInput(body.cgpa, "cgpa", { min: 0, max: 10 });
    }

    if (isUpdate && Object.keys(sanitized).length === 0) {
        throw createHttpError(
            `At least one updatable field (${UPDATABLE_FIELDS.join(", ")}) must be provided.`,
            400
        );
    }

    return sanitized;
};

/**
 * Builds a Mongoose query filter from :id, supporting both MongoDB ObjectId and studentId.
 * Rejects malformed identifiers with 400 Bad Request.
 */
const buildStudentIdFilter = (rawId) => {
    if (typeof rawId !== "string" || rawId.trim() === "") {
        throw createHttpError("Student ID is required.", 400);
    }
    const id = rawId.trim();
    if (OBJECT_ID_PATTERN.test(id) && mongoose.isValidObjectId(id)) {
        return { _id: id };
    }
    if (STUDENT_ID_PATTERN.test(id)) {
        return { studentId: id.toUpperCase() };
    }
    throw createHttpError(`Invalid student ID format: '${id}'.`, 400);
};

const mapPersistenceError = (error) => {
    if (error.statusCode) {
        return error;
    }
    if (error.name === "ValidationError") {
        const messages = Object.values(error.errors).map(err => err.message);
        return createHttpError(messages.join("; ") || "Validation failed.", 400);
    }
    if (error.name === "CastError") {
        return createHttpError(`Invalid value for '${error.path}': ${error.value}.`, 400);
    }
    if (error.code === 11000) {
        const duplicateFields = error.keyPattern ? Object.keys(error.keyPattern) : [];
        const fieldLabel = duplicateFields.length > 0 ? duplicateFields.join(", ") : "unique field";
        return createHttpError(`A student with the same ${fieldLabel} already exists.`, 409);
    }
    return error;
};

const formatStudentWithRisk = (studentDoc) => {
    const plain = typeof studentDoc.toObject === "function" ? studentDoc.toObject() : studentDoc;
    return {
        ...plain,
        riskLevel: calculateRiskLevel(plain.attendancePercentage, plain.marksPercentage)
    };
};

/**
 * GET /api/v1/admin/students
 * Lists students with search, departmentId & riskLevel filters, pagination,
 * supportRequestCount, and computed riskLevel.
 */
const getStudents = async (req, res, next) => {
    try {
        const page = parsePositiveIntParam(req.query.page, "page", 1, 1, 100000);
        const limit = parsePositiveIntParam(req.query.limit, "limit", 10, 1, 100);
        const riskLevelFilter = normalizeRiskLevelParam(req.query.riskLevel);

        if (req.query.search !== undefined && typeof req.query.search !== "string") {
            throw createHttpError("Query parameter 'search' must be a string.", 400);
        }
        if (req.query.departmentId !== undefined && typeof req.query.departmentId !== "string") {
            throw createHttpError("Query parameter 'departmentId' must be a string.", 400);
        }

        const search = req.query.search ? req.query.search.trim() : "";
        const departmentId = req.query.departmentId ? req.query.departmentId.trim().toUpperCase() : "";

        const baseMatch = {};
        if (departmentId) {
            baseMatch.departmentId = departmentId;
        }
        if (search) {
            const searchRegex = new RegExp(escapeRegex(search), "i");
            baseMatch.$or = [
                { name: searchRegex },
                { studentId: searchRegex },
                { departmentId: searchRegex }
            ];
        }

        const pipeline = [];
        if (Object.keys(baseMatch).length > 0) {
            pipeline.push({ $match: baseMatch });
        }

        pipeline.push({
            $addFields: {
                riskLevel: {
                    $switch: {
                        branches: [
                            {
                                case: {
                                    $or: [
                                        {
                                            $and: [
                                                { $isNumber: "$attendancePercentage" },
                                                { $lt: ["$attendancePercentage", 60] }
                                            ]
                                        },
                                        {
                                            $and: [
                                                { $isNumber: "$marksPercentage" },
                                                { $lt: ["$marksPercentage", 40] }
                                            ]
                                        }
                                    ]
                                },
                                then: "High"
                            },
                            {
                                case: {
                                    $or: [
                                        {
                                            $and: [
                                                { $isNumber: "$attendancePercentage" },
                                                { $lt: ["$attendancePercentage", 75] }
                                            ]
                                        },
                                        {
                                            $and: [
                                                { $isNumber: "$marksPercentage" },
                                                { $lt: ["$marksPercentage", 60] }
                                            ]
                                        }
                                    ]
                                },
                                then: "Medium"
                            }
                        ],
                        default: "Low"
                    }
                }
            }
        });

        if (riskLevelFilter) {
            pipeline.push({ $match: { riskLevel: riskLevelFilter } });
        }

        const skip = (page - 1) * limit;

        pipeline.push({
            $facet: {
                metadata: [{ $count: "total" }],
                items: [
                    { $sort: { createdAt: -1, studentId: 1 } },
                    { $skip: skip },
                    { $limit: limit },
                    {
                        $lookup: {
                            from: SupportRequest.collection.name,
                            let: { sid: "$studentId" },
                            pipeline: [
                                { $match: { $expr: { $eq: ["$studentId", "$$sid"] } } },
                                { $count: "count" }
                            ],
                            as: "supportStats"
                        }
                    },
                    {
                        $project: {
                            _id: 0,
                            studentId: 1,
                            name: 1,
                            course: 1,
                            semester: 1,
                            departmentId: { $ifNull: ["$departmentId", null] },
                            attendancePercentage: { $ifNull: ["$attendancePercentage", null] },
                            marksPercentage: { $ifNull: ["$marksPercentage", null] },
                            cgpa: { $ifNull: ["$cgpa", null] },
                            supportRequestCount: {
                                $ifNull: [{ $arrayElemAt: ["$supportStats.count", 0] }, 0]
                            },
                            riskLevel: 1
                        }
                    }
                ]
            }
        });

        const [result] = await Student.aggregate(pipeline);
        const total = result?.metadata?.[0]?.total || 0;
        const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

        return res.status(200).json({
            status: "success",
            data: {
                students: result?.items || [],
                pagination: {
                    total,
                    page,
                    limit,
                    totalPages,
                    hasNextPage: page < totalPages,
                    hasPrevPage: page > 1
                }
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

/**
 * GET /api/v1/admin/students/:id
 * Returns complete student profile including department, academic details,
 * support requests, appointments, teacher referrals, early warnings, and interventions.
 */
const getStudentById = async (req, res, next) => {
    try {
        const filter = buildStudentIdFilter(req.params.id);
        const student = await Student.findOne(filter).lean();

        if (!student) {
            throw createHttpError(`Student not found for identifier '${req.params.id}'.`, 404);
        }

        const riskLevel = calculateRiskLevel(
            student.attendancePercentage,
            student.marksPercentage
        );

        const declineAlerts = await syncStudentDeclineAlerts(student);

        const [
            department,
            supportRequests,
            appointments,
            teacherReferrals,
            earlyWarnings,
            interventions
        ] = await Promise.all([
            student.departmentId
                ? Department.findOne(
                    { departmentId: student.departmentId },
                    { _id: 0, departmentId: 1, name: 1, description: 1, icon: 1 }
                ).lean()
                : Promise.resolve(null),
            SupportRequest.find({ studentId: student.studentId }).sort({ createdAt: -1 }).lean(),
            Appointment.find({ studentId: student.studentId }).sort({ createdAt: -1 }).lean(),
            TeacherReferral.find({ studentId: student.studentId }).sort({ createdAt: -1 }).lean(),
            EarlyWarning.find({ studentId: student.studentId }).sort({ createdAt: -1 }).lean(),
            Intervention.find({ studentId: student.studentId }).sort({ createdAt: -1 }).lean()
        ]);

        return res.status(200).json({
            status: "success",
            data: {
                student: {
                    ...student,
                    riskLevel
                },
                department: department || null,
                academicDetails: {
                    course: student.course,
                    semester: student.semester,
                    departmentId: student.departmentId || null,
                    attendancePercentage: student.attendancePercentage ?? null,
                    marksPercentage: student.marksPercentage ?? null,
                    cgpa: student.cgpa ?? null,
                    attendanceHistory: Array.isArray(student.attendanceHistory) ? student.attendanceHistory : [],
                    academicHistory: Array.isArray(student.academicHistory) ? student.academicHistory : [],
                    riskLevel
                },
                supportRequests,
                appointments,
                teacherReferrals,
                earlyWarnings,
                declineAlerts,
                interventions
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

/**
 * POST /api/v1/admin/students
 * Creates a new student record with validation.
 */
const createStudent = async (req, res, next) => {
    try {
        const payload = validateStudentPayload(req.body, { isUpdate: false });
        const created = await Student.create(payload);
        await syncStudentDeclineAlerts(created.toObject());

        return res.status(201).json({
            status: "success",
            data: {
                student: formatStudentWithRisk(created)
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

/**
 * PATCH /api/v1/admin/students/:id
 * Updates student and academic details with validation.
 */
const updateStudent = async (req, res, next) => {
    try {
        const filter = buildStudentIdFilter(req.params.id);
        const updates = validateStudentPayload(req.body, { isUpdate: true });

        const updated = await Student.findOneAndUpdate(
            filter,
            { $set: updates },
            {
                returnDocument: "after",
                runValidators: true,
                context: "query"
            }
        );

        if (!updated) {
            throw createHttpError(`Student not found for identifier '${req.params.id}'.`, 404);
        }

        await syncStudentDeclineAlerts(updated.toObject());

        return res.status(200).json({
            status: "success",
            data: {
                student: formatStudentWithRisk(updated)
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

module.exports = {
    getStudents,
    getStudentById,
    createStudent,
    updateStudent
};
