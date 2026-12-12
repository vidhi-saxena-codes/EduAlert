const crypto = require("crypto");
const mongoose = require("mongoose");
const { TeacherReferral, Student, Department } = require("../models");

const VALID_STATUSES = ["Pending", "Under Review", "Resolved", "Dismissed"];
const VALID_SORT_FIELDS = ["createdAt", "updatedAt", "status", "teacherName"];
const VALID_SORT_ORDERS = ["asc", "desc"];

const CUSTOM_ID_PATTERN = /^[A-Za-z0-9_-]{2,40}$/;
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

const UPDATABLE_FIELDS = ["status", "departmentId"];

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

const buildReferralIdFilter = (rawId) => {
    if (typeof rawId !== "string" || rawId.trim() === "") {
        throw createHttpError("Referral ID is required.", 400);
    }
    const id = rawId.trim();
    if (OBJECT_ID_PATTERN.test(id) && mongoose.isValidObjectId(id)) {
        return { _id: id };
    }
    if (CUSTOM_ID_PATTERN.test(id)) {
        return { referralId: id.toUpperCase() };
    }
    throw createHttpError(`Invalid referral ID format: '${id}'.`, 400);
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
    if (!CUSTOM_ID_PATTERN.test(deptId)) {
        throw createHttpError(`Invalid departmentId format: '${deptId}'.`, 400);
    }
    const department = await Department.findOne(
        { departmentId: deptId },
        { _id: 0, departmentId: 1, name: 1, description: 1, icon: 1 }
    ).lean();

    if (!department) {
        throw createHttpError(`Referenced department not found for '${deptId}'.`, 404);
    }
    return department;
};

const generateReferralId = () => {
    const randomSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `REF-${Date.now()}-${randomSuffix}`;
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
        return createHttpError(`A teacher referral with the same ${fieldLabel} already exists.`, 409);
    }
    return error;
};

/**
 * GET /api/v1/admin/referrals
 * Lists teacher referrals with search, status & departmentId filtering,
 * sorting, pagination, and populated student & department details.
 */
const getReferrals = async (req, res, next) => {
    try {
        const page = parsePositiveIntParam(req.query.page, "page", 1, 1, 100000);
        const limit = parsePositiveIntParam(req.query.limit, "limit", 10, 1, 100);

        const statusFilter = normalizeEnumValue(req.query.status, "status", VALID_STATUSES, { optional: true });
        const sortBy = normalizeEnumValue(req.query.sortBy, "sortBy", VALID_SORT_FIELDS, { optional: true }) || "createdAt";
        const rawOrder = req.query.order !== undefined ? req.query.order : req.query.sortOrder;
        const order = normalizeEnumValue(rawOrder, "order", VALID_SORT_ORDERS, { optional: true }) || "desc";

        for (const param of ["search", "departmentId"]) {
            if (req.query[param] !== undefined && typeof req.query[param] !== "string") {
                throw createHttpError(`Query parameter '${param}' must be a string.`, 400);
            }
        }

        const search = req.query.search ? req.query.search.trim() : "";
        const departmentId = req.query.departmentId ? req.query.departmentId.trim().toUpperCase() : "";

        const filter = {};
        if (statusFilter) {
            filter.status = statusFilter;
        }
        if (departmentId) {
            filter.departmentId = departmentId;
        }
        if (search) {
            const searchRegex = new RegExp(escapeRegex(search), "i");
            filter.$or = [
                { referralId: searchRegex },
                { studentName: searchRegex },
                { studentId: searchRegex },
                { teacherName: searchRegex }
            ];
        }

        const sortDirection = order === "asc" ? 1 : -1;
        const skip = (page - 1) * limit;

        const [referrals, total] = await Promise.all([
            TeacherReferral.find(filter)
                .sort({ [sortBy]: sortDirection, _id: sortDirection })
                .skip(skip)
                .limit(limit)
                .populate(STUDENT_POPULATE)
                .populate(DEPARTMENT_POPULATE)
                .lean(),
            TeacherReferral.countDocuments(filter)
        ]);

        const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

        return res.status(200).json({
            status: "success",
            data: {
                referrals,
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
 * GET /api/v1/admin/referrals/:id
 * Returns teacher referral, student, and department details by ObjectId or referralId.
 */
const getReferralById = async (req, res, next) => {
    try {
        const filter = buildReferralIdFilter(req.params.id);

        const referral = await TeacherReferral.findOne(filter)
            .populate(STUDENT_POPULATE)
            .populate(DEPARTMENT_POPULATE)
            .lean();

        if (!referral) {
            throw createHttpError(`Teacher referral not found for identifier '${req.params.id}'.`, 404);
        }

        return res.status(200).json({
            status: "success",
            data: {
                referral,
                student: referral.student || null,
                department: referral.department || null
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

/**
 * POST /api/v1/admin/referrals
 * Creates a teacher referral after validating fields and resolving student & department records.
 */
const createReferral = async (req, res, next) => {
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

        let referralId;
        if (body.referralId !== undefined) {
            const rawRefId = parseRequiredString(body.referralId, "referralId", 40).toUpperCase();
            if (!CUSTOM_ID_PATTERN.test(rawRefId)) {
                throw createHttpError(
                    "Field 'referralId' must be 2-40 characters using letters, numbers, hyphens, or underscores.",
                    400
                );
            }
            referralId = rawRefId;
        } else {
            referralId = generateReferralId();
        }

        const teacherName = parseRequiredString(body.teacherName, "teacherName", 120);
        const reason = parseRequiredString(body.reason, "reason", 1500);

        const studentName = body.studentName !== undefined
            ? parseRequiredString(body.studentName, "studentName", 120)
            : student.name;

        const status = body.status !== undefined
            ? normalizeEnumValue(body.status, "status", VALID_STATUSES)
            : "Pending";

        const created = await TeacherReferral.create({
            referralId,
            studentId: student.studentId,
            studentName,
            teacherName,
            departmentId: department.departmentId,
            reason,
            status
        });

        const populated = await TeacherReferral.findById(created._id)
            .populate(STUDENT_POPULATE)
            .populate(DEPARTMENT_POPULATE)
            .lean();

        return res.status(201).json({
            status: "success",
            data: {
                referral: populated
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

/**
 * PATCH /api/v1/admin/referrals/:id
 * Updates status and/or explicitly provided departmentId with validation.
 */
const updateReferral = async (req, res, next) => {
    try {
        const filter = buildReferralIdFilter(req.params.id);
        const body = req.body;

        if (!body || typeof body !== "object" || Array.isArray(body)) {
            throw createHttpError("Request body must be a JSON object.", 400);
        }

        const unsupportedFields = Object.keys(body).filter(key => !UPDATABLE_FIELDS.includes(key));
        if (unsupportedFields.length > 0) {
            throw createHttpError(
                `Unsupported update field(s): ${unsupportedFields.join(", ")}. Only ${UPDATABLE_FIELDS.join(", ")} can be updated.`,
                400
            );
        }

        const updates = {};

        if (body.status !== undefined) {
            updates.status = normalizeEnumValue(body.status, "status", VALID_STATUSES);
        }

        if (body.departmentId !== undefined) {
            const department = await resolveDepartmentReference(body.departmentId);
            updates.departmentId = department.departmentId;
        }

        if (Object.keys(updates).length === 0) {
            throw createHttpError(
                `At least one updatable field (${UPDATABLE_FIELDS.join(", ")}) must be provided.`,
                400
            );
        }

        const updated = await TeacherReferral.findOneAndUpdate(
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
            throw createHttpError(`Teacher referral not found for identifier '${req.params.id}'.`, 404);
        }

        return res.status(200).json({
            status: "success",
            data: {
                referral: updated
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

module.exports = {
    getReferrals,
    getReferralById,
    createReferral,
    updateReferral
};
