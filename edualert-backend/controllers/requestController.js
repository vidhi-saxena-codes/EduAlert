const crypto = require("crypto");
const mongoose = require("mongoose");
const {
    SupportRequest,
    Student,
    Department,
    Intervention
} = require("../models");

const VALID_STATUSES = ["Pending", "In Progress", "Resolved"];
const VALID_PRIORITIES = ["Normal", "High", "Urgent"];
const VALID_SORT_FIELDS = ["createdAt", "updatedAt", "status", "priority"];
const VALID_SORT_ORDERS = ["asc", "desc"];

const CUSTOM_ID_PATTERN = /^[A-Za-z0-9_-]{2,40}$/;
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

const UPDATABLE_FIELDS = [
    "status",
    "priority",
    "departmentId",
    "assignedTo",
    "resolutionNote"
];

const STUDENT_POPULATE = {
    path: "student",
    select: "-_id studentId name email course semester departmentId attendancePercentage marksPercentage"
};

const DEPARTMENT_POPULATE = {
    path: "department",
    select: "-_id departmentId name description icon"
};

const createHttpError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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

const normalizeEnumValue = (value, fieldName, allowedValues, { optional = false } = {}) => {
    if (value === undefined || (optional && value === "")) {
        return undefined;
    }
    if (typeof value !== "string") {
        throw createHttpError(
            `Field '${fieldName}' must be one of: ${allowedValues.join(", ")}.`,
            400
        );
    }
    const normalized = value.trim().toLowerCase();
    const matched = allowedValues.find(item => item.toLowerCase() === normalized);
    if (!matched) {
        throw createHttpError(
            `Field '${fieldName}' must be one of: ${allowedValues.join(", ")}.`,
            400
        );
    }
    return matched;
};

const parseRequiredString = (value, fieldName, maxLength) => {
    if (typeof value !== "string" || value.trim() === "") {
        throw createHttpError(`Field '${fieldName}' must be a non-empty string.`, 400);
    }
    const trimmed = value.trim();
    if (maxLength && trimmed.length > maxLength) {
        throw createHttpError(`Field '${fieldName}' cannot exceed ${maxLength} characters.`, 400);
    }
    return trimmed;
};

const buildRequestIdFilter = (rawId) => {
    if (typeof rawId !== "string" || rawId.trim() === "") {
        throw createHttpError("Support request ID is required.", 400);
    }
    const id = rawId.trim();
    if (OBJECT_ID_PATTERN.test(id) && mongoose.isValidObjectId(id)) {
        return { _id: id };
    }
    if (CUSTOM_ID_PATTERN.test(id)) {
        return { requestId: id.toUpperCase() };
    }
    throw createHttpError(`Invalid support request ID format: '${id}'.`, 400);
};

const resolveStudentReference = async (rawStudentId) => {
    if (typeof rawStudentId !== "string" || rawStudentId.trim() === "") {
        throw createHttpError("Field 'studentId' must be a non-empty string.", 400);
    }
    const trimmed = rawStudentId.trim();
    let filter;
    if (OBJECT_ID_PATTERN.test(trimmed) && mongoose.isValidObjectId(trimmed)) {
        filter = { _id: trimmed };
    } else if (CUSTOM_ID_PATTERN.test(trimmed)) {
        filter = { studentId: trimmed.toUpperCase() };
    } else {
        throw createHttpError(`Invalid studentId format: '${trimmed}'.`, 400);
    }

    const student = await Student.findOne(
        filter,
        { _id: 0, studentId: 1, name: 1, email: 1, course: 1, semester: 1, departmentId: 1 }
    ).lean();

    if (!student) {
        throw createHttpError(`Referenced student not found for '${trimmed}'.`, 404);
    }
    return student;
};

const resolveDepartmentReference = async (rawDepartmentId) => {
    const deptId = parseRequiredString(rawDepartmentId, "departmentId", 40).toUpperCase();
    const department = await Department.findOne(
        { departmentId: deptId },
        { _id: 0, departmentId: 1, name: 1 }
    ).lean();

    if (!department) {
        throw createHttpError(`Invalid departmentId: department '${deptId}' does not exist.`, 400);
    }
    return department;
};

const generateRequestId = () => {
    const randomSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `REQ-${Date.now()}-${randomSuffix}`;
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
        return createHttpError(`A support request with the same ${fieldLabel} already exists.`, 409);
    }
    return error;
};

/**
 * GET /api/v1/admin/requests
 * Lists support requests with search, filters, sorting, pagination,
 * and populated student & department details.
 */
const getRequests = async (req, res, next) => {
    try {
        const page = parsePositiveIntParam(req.query.page, "page", 1, 1, 100000);
        const limit = parsePositiveIntParam(req.query.limit, "limit", 10, 1, 100);

        const statusFilter = normalizeEnumValue(req.query.status, "status", VALID_STATUSES, { optional: true });
        const priorityFilter = normalizeEnumValue(req.query.priority, "priority", VALID_PRIORITIES, { optional: true });
        const sortBy = normalizeEnumValue(req.query.sortBy, "sortBy", VALID_SORT_FIELDS, { optional: true }) || "createdAt";
        const rawOrder = req.query.order !== undefined ? req.query.order : req.query.sortOrder;
        const order = normalizeEnumValue(rawOrder, "order", VALID_SORT_ORDERS, { optional: true }) || "desc";

        for (const param of ["search", "departmentId", "category"]) {
            if (req.query[param] !== undefined && typeof req.query[param] !== "string") {
                throw createHttpError(`Query parameter '${param}' must be a string.`, 400);
            }
        }

        const search = req.query.search ? req.query.search.trim() : "";
        const departmentId = req.query.departmentId ? req.query.departmentId.trim().toUpperCase() : "";
        const category = req.query.category ? req.query.category.trim() : "";

        const filter = {};
        if (statusFilter) {
            filter.status = statusFilter;
        }
        if (priorityFilter) {
            filter.priority = priorityFilter;
        }
        if (departmentId) {
            filter.departmentId = departmentId;
        }
        if (category) {
            filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
        }
        if (search) {
            const searchRegex = new RegExp(escapeRegex(search), "i");
            filter.$or = [
                { requestId: searchRegex },
                { studentName: searchRegex },
                { studentId: searchRegex }
            ];
        }

        const sortDirection = order === "asc" ? 1 : -1;
        const skip = (page - 1) * limit;

        const [requests, total] = await Promise.all([
            SupportRequest.find(filter)
                .sort({ [sortBy]: sortDirection, _id: sortDirection })
                .skip(skip)
                .limit(limit)
                .populate(STUDENT_POPULATE)
                .populate(DEPARTMENT_POPULATE)
                .lean(),
            SupportRequest.countDocuments(filter)
        ]);

        const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

        return res.status(200).json({
            status: "success",
            data: {
                requests,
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
 * GET /api/v1/admin/requests/:id
 * Returns full support request details along with related student, department,
 * and intervention/history information.
 */
const getRequestById = async (req, res, next) => {
    try {
        const filter = buildRequestIdFilter(req.params.id);

        const requestDoc = await SupportRequest.findOne(filter)
            .populate(STUDENT_POPULATE)
            .populate(DEPARTMENT_POPULATE)
            .lean();

        if (!requestDoc) {
            throw createHttpError(`Support request not found for identifier '${req.params.id}'.`, 404);
        }

        const interventions = await Intervention.find({ studentId: requestDoc.studentId })
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            status: "success",
            data: {
                request: requestDoc,
                student: requestDoc.student || null,
                department: requestDoc.department || null,
                interventions,
                history: {
                    status: requestDoc.status,
                    assignedTo: requestDoc.assignedTo ?? null,
                    resolutionNote: requestDoc.resolutionNote ?? "",
                    createdAt: requestDoc.createdAt,
                    updatedAt: requestDoc.updatedAt,
                    interventionsCount: interventions.length
                }
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

/**
 * POST /api/v1/admin/requests
 * Creates a support request after validating payload, resolving student reference,
 * and verifying explicitly supplied departmentId (no auto-routing).
 */
const createRequest = async (req, res, next) => {
    try {
        const body = req.body;
        if (!body || typeof body !== "object" || Array.isArray(body)) {
            throw createHttpError("Request body must be a JSON object.", 400);
        }

        if (body.studentId === undefined) {
            throw createHttpError("Field 'studentId' is required.", 400);
        }
        if (body.departmentId === undefined) {
            throw createHttpError("Field 'departmentId' is required.", 400);
        }

        const [student, department] = await Promise.all([
            resolveStudentReference(body.studentId),
            resolveDepartmentReference(body.departmentId)
        ]);

        let requestId;
        if (body.requestId !== undefined) {
            const rawReqId = parseRequiredString(body.requestId, "requestId", 40).toUpperCase();
            if (!CUSTOM_ID_PATTERN.test(rawReqId)) {
                throw createHttpError(
                    "Field 'requestId' must be 2-40 characters using letters, numbers, hyphens, or underscores.",
                    400
                );
            }
            requestId = rawReqId;
        } else {
            requestId = generateRequestId();
        }

        const category = parseRequiredString(body.category, "category", 100);
        const title = parseRequiredString(body.title, "title", 200);
        const description = parseRequiredString(body.description, "description", 2000);

        const studentName = body.studentName !== undefined
            ? parseRequiredString(body.studentName, "studentName", 120)
            : student.name;

        const priority = body.priority !== undefined
            ? normalizeEnumValue(body.priority, "priority", VALID_PRIORITIES)
            : "Normal";

        const status = body.status !== undefined
            ? normalizeEnumValue(body.status, "status", VALID_STATUSES)
            : "Pending";

        let assignedTo = null;
        if (body.assignedTo !== undefined && body.assignedTo !== null) {
            assignedTo = parseRequiredString(body.assignedTo, "assignedTo", 120);
        }

        let resolutionNote = "";
        if (body.resolutionNote !== undefined) {
            if (typeof body.resolutionNote !== "string") {
                throw createHttpError("Field 'resolutionNote' must be a string.", 400);
            }
            if (body.resolutionNote.trim().length > 2000) {
                throw createHttpError("Field 'resolutionNote' cannot exceed 2000 characters.", 400);
            }
            resolutionNote = body.resolutionNote.trim();
        }

        const created = await SupportRequest.create({
            requestId,
            studentId: student.studentId,
            studentName,
            departmentId: department.departmentId,
            category,
            title,
            description,
            priority,
            status,
            assignedTo,
            resolutionNote
        });

        const populated = await SupportRequest.findById(created._id)
            .populate(STUDENT_POPULATE)
            .populate(DEPARTMENT_POPULATE)
            .lean();

        return res.status(201).json({
            status: "success",
            data: {
                request: populated
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

/**
 * PATCH /api/v1/admin/requests/:id
 * Updates status, priority, departmentId, assignedTo, and/or resolutionNote with validation.
 */
const updateRequest = async (req, res, next) => {
    try {
        const filter = buildRequestIdFilter(req.params.id);
        const body = req.body;

        if (!body || typeof body !== "object" || Array.isArray(body)) {
            throw createHttpError("Request body must be a JSON object.", 400);
        }

        const updates = {};

        if (body.status !== undefined) {
            updates.status = normalizeEnumValue(body.status, "status", VALID_STATUSES);
        }

        if (body.priority !== undefined) {
            updates.priority = normalizeEnumValue(body.priority, "priority", VALID_PRIORITIES);
        }

        if (body.departmentId !== undefined) {
            const department = await resolveDepartmentReference(body.departmentId);
            updates.departmentId = department.departmentId;
        }

        if (body.assignedTo !== undefined) {
            if (body.assignedTo === null) {
                updates.assignedTo = null;
            } else if (typeof body.assignedTo === "string") {
                const trimmed = body.assignedTo.trim();
                updates.assignedTo = trimmed === "" ? null : trimmed;
            } else {
                throw createHttpError("Field 'assignedTo' must be a string or null.", 400);
            }
        }

        if (body.resolutionNote !== undefined) {
            if (typeof body.resolutionNote !== "string") {
                throw createHttpError("Field 'resolutionNote' must be a string.", 400);
            }
            const trimmed = body.resolutionNote.trim();
            if (trimmed.length > 2000) {
                throw createHttpError("Field 'resolutionNote' cannot exceed 2000 characters.", 400);
            }
            updates.resolutionNote = trimmed;
        }

        if (Object.keys(updates).length === 0) {
            throw createHttpError(
                `At least one updatable field (${UPDATABLE_FIELDS.join(", ")}) must be provided.`,
                400
            );
        }

        const updated = await SupportRequest.findOneAndUpdate(
            filter,
            { $set: updates },
            {
                returnDocument: "after",
                runValidators: true,
                context: "query"
            }
        )
            .populate(STUDENT_POPULATE)
            .populate(DEPARTMENT_POPULATE)
            .lean();

        if (!updated) {
            throw createHttpError(`Support request not found for identifier '${req.params.id}'.`, 404);
        }

        return res.status(200).json({
            status: "success",
            data: {
                request: updated
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

module.exports = {
    getRequests,
    getRequestById,
    createRequest,
    updateRequest
};
