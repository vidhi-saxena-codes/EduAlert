const crypto = require("crypto");
const mongoose = require("mongoose");
const {
    EarlyWarning,
    Intervention,
    Student
} = require("../models");

const VALID_RISK_LEVELS = ["Low", "Medium", "High"];
const VALID_WARNING_STATUSES = ["Active", "Acknowledged", "Resolved", "Dismissed"];
const VALID_SORT_FIELDS = ["createdAt", "updatedAt", "riskLevel", "status"];
const VALID_SORT_ORDERS = ["asc", "desc"];

const CUSTOM_ID_PATTERN = /^[A-Za-z0-9_-]{2,40}$/;
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;
const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const UPDATABLE_WARNING_FIELDS = ["status"];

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

const parseOptionalString = (value, fieldName, maxLength) => {
    if (typeof value !== "string") {
        throw createHttpError(`Field '${fieldName}' must be a string.`, 400);
    }
    const trimmed = value.trim();
    if (maxLength && trimmed.length > maxLength) {
        throw createHttpError(`Field '${fieldName}' cannot exceed ${maxLength} characters.`, 400);
    }
    return trimmed;
};

const parseValidDate = (value, fieldName) => {
    if (
        typeof value === "boolean" ||
        typeof value === "number" ||
        value === null ||
        Array.isArray(value) ||
        (typeof value === "object" && !(value instanceof Date))
    ) {
        throw createHttpError(`Field '${fieldName}' must be a valid date string.`, 400);
    }

    if (value instanceof Date) {
        if (Number.isNaN(value.getTime())) {
            throw createHttpError(`Field '${fieldName}' must be a valid date.`, 400);
        }
        return value;
    }

    const trimmed = value.trim();
    if (trimmed === "") {
        throw createHttpError(`Field '${fieldName}' must be a valid date string.`, 400);
    }

    const dateOnlyMatch = DATE_ONLY_PATTERN.exec(trimmed);
    if (dateOnlyMatch) {
        const year = Number.parseInt(dateOnlyMatch[1], 10);
        const month = Number.parseInt(dateOnlyMatch[2], 10);
        const day = Number.parseInt(dateOnlyMatch[3], 10);
        const parsed = new Date(Date.UTC(year, month - 1, day));
        if (
            parsed.getUTCFullYear() !== year ||
            parsed.getUTCMonth() !== month - 1 ||
            parsed.getUTCDate() !== day
        ) {
            throw createHttpError(`Field '${fieldName}' is not a valid calendar date: '${trimmed}'.`, 400);
        }
        return parsed;
    }

    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})T/.exec(trimmed);
    if (isoMatch) {
        const year = Number.parseInt(isoMatch[1], 10);
        const month = Number.parseInt(isoMatch[2], 10);
        const day = Number.parseInt(isoMatch[3], 10);
        const calendarCheck = new Date(Date.UTC(year, month - 1, day));
        if (
            calendarCheck.getUTCFullYear() !== year ||
            calendarCheck.getUTCMonth() !== month - 1 ||
            calendarCheck.getUTCDate() !== day
        ) {
            throw createHttpError(`Field '${fieldName}' is not a valid calendar date: '${trimmed}'.`, 400);
        }
    }

    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
        throw createHttpError(`Field '${fieldName}' is not a valid date: '${trimmed}'.`, 400);
    }
    return parsed;
};

const buildWarningIdFilter = (rawId) => {
    if (typeof rawId !== "string" || rawId.trim() === "") {
        throw createHttpError("Early warning ID is required.", 400);
    }
    const id = rawId.trim();
    if (OBJECT_ID_PATTERN.test(id) && mongoose.isValidObjectId(id)) {
        return { _id: id };
    }
    if (CUSTOM_ID_PATTERN.test(id)) {
        return { warningId: id.toUpperCase() };
    }
    throw createHttpError(`Invalid early warning ID format: '${id}'.`, 400);
};

const generateInterventionId = () => {
    const randomSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `INT-${Date.now()}-${randomSuffix}`;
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
        return createHttpError(`A record with the same ${fieldLabel} already exists.`, 409);
    }
    return error;
};

/**
 * GET /api/v1/admin/early-warnings
 * Lists early warnings with search (studentId / studentName),
 * filters (riskLevel, status, departmentId), sorting, pagination,
 * and populated student & department details.
 */
const getEarlyWarnings = async (req, res, next) => {
    try {
        const page = parsePositiveIntParam(req.query.page, "page", 1, 1, 100000);
        const limit = parsePositiveIntParam(req.query.limit, "limit", 10, 1, 100);

        const riskLevelFilter = normalizeEnumValue(req.query.riskLevel, "riskLevel", VALID_RISK_LEVELS, { optional: true });
        const statusFilter = normalizeEnumValue(req.query.status, "status", VALID_WARNING_STATUSES, { optional: true });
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
        if (riskLevelFilter) {
            filter.riskLevel = riskLevelFilter;
        }
        if (statusFilter) {
            filter.status = statusFilter;
        }
        if (departmentId) {
            filter.departmentId = departmentId;
        }

        if (search) {
            const searchRegex = new RegExp(escapeRegex(search), "i");
            const matchingStudentIds = await Student.distinct("studentId", { name: searchRegex });
            const searchOr = [{ studentId: searchRegex }];
            if (matchingStudentIds.length > 0) {
                searchOr.push({ studentId: { $in: matchingStudentIds } });
            }
            filter.$or = searchOr;
        }

        const sortDirection = order === "asc" ? 1 : -1;
        const skip = (page - 1) * limit;

        const [earlyWarnings, total] = await Promise.all([
            EarlyWarning.find(filter)
                .sort({ [sortBy]: sortDirection, _id: sortDirection })
                .skip(skip)
                .limit(limit)
                .populate(STUDENT_POPULATE)
                .populate(DEPARTMENT_POPULATE)
                .lean(),
            EarlyWarning.countDocuments(filter)
        ]);

        const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

        return res.status(200).json({
            status: "success",
            data: {
                earlyWarnings,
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
 * GET /api/v1/admin/early-warnings/:id
 * Returns an early warning by ObjectId or warningId along with student,
 * department, and related interventions.
 */
const getEarlyWarningById = async (req, res, next) => {
    try {
        const filter = buildWarningIdFilter(req.params.id);

        const earlyWarning = await EarlyWarning.findOne(filter)
            .populate(STUDENT_POPULATE)
            .populate(DEPARTMENT_POPULATE)
            .lean();

        if (!earlyWarning) {
            throw createHttpError(`Early warning not found for identifier '${req.params.id}'.`, 404);
        }

        const interventions = await Intervention.find({ warningId: earlyWarning.warningId })
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            status: "success",
            data: {
                earlyWarning,
                student: earlyWarning.student || null,
                department: earlyWarning.department || null,
                interventions
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

/**
 * PATCH /api/v1/admin/early-warnings/:id
 * Updates early warning status (Active, Acknowledged, Resolved, Dismissed).
 */
const updateEarlyWarning = async (req, res, next) => {
    try {
        const filter = buildWarningIdFilter(req.params.id);
        const body = req.body;

        if (!body || typeof body !== "object" || Array.isArray(body)) {
            throw createHttpError("Request body must be a JSON object.", 400);
        }

        const unsupportedFields = Object.keys(body).filter(key => !UPDATABLE_WARNING_FIELDS.includes(key));
        if (unsupportedFields.length > 0) {
            throw createHttpError(
                `Unsupported update field(s): ${unsupportedFields.join(", ")}. Only ${UPDATABLE_WARNING_FIELDS.join(", ")} can be updated.`,
                400
            );
        }

        if (body.status === undefined) {
            throw createHttpError("Field 'status' is required for update.", 400);
        }

        const status = normalizeEnumValue(body.status, "status", VALID_WARNING_STATUSES);

        const updated = await EarlyWarning.findOneAndUpdate(
            filter,
            { $set: { status } },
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
            throw createHttpError(`Early warning not found for identifier '${req.params.id}'.`, 404);
        }

        return res.status(200).json({
            status: "success",
            data: {
                earlyWarning: updated
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

/**
 * POST /api/v1/admin/early-warnings/:id/interventions
 * Creates an intervention linked to the specified warning, deriving studentId
 * and departmentId strictly from the warning record.
 */
const createWarningIntervention = async (req, res, next) => {
    try {
        const warningFilter = buildWarningIdFilter(req.params.id);
        const body = req.body;

        if (!body || typeof body !== "object" || Array.isArray(body)) {
            throw createHttpError("Request body must be a JSON object.", 400);
        }

        const warning = await EarlyWarning.findOne(
            warningFilter,
            { _id: 0, warningId: 1, studentId: 1, departmentId: 1 }
        ).lean();

        if (!warning) {
            throw createHttpError(`Early warning not found for identifier '${req.params.id}'.`, 404);
        }

        const actionTaken = parseRequiredString(body.actionTaken, "actionTaken", 500);

        const notes = body.notes !== undefined
            ? parseOptionalString(body.notes, "notes", 2000)
            : "";

        let assignedTo = "University Admin";
        if (body.assignedTo !== undefined && body.assignedTo !== null) {
            const trimmedAssignedTo = parseOptionalString(body.assignedTo, "assignedTo", 120);
            if (trimmedAssignedTo !== "") {
                assignedTo = trimmedAssignedTo;
            }
        }

        let followUpDate = null;
        if (body.followUpDate !== undefined && body.followUpDate !== null) {
            followUpDate = parseValidDate(body.followUpDate, "followUpDate");
        }

        let interventionId;
        if (body.interventionId !== undefined) {
            const rawIntId = parseRequiredString(body.interventionId, "interventionId", 40).toUpperCase();
            if (!CUSTOM_ID_PATTERN.test(rawIntId)) {
                throw createHttpError(
                    "Field 'interventionId' must be 2-40 characters using letters, numbers, hyphens, or underscores.",
                    400
                );
            }
            interventionId = rawIntId;
        } else {
            interventionId = generateInterventionId();
        }

        // Always derive warningId, studentId, and departmentId from the warning record
        const created = await Intervention.create({
            interventionId,
            warningId: warning.warningId,
            studentId: warning.studentId,
            departmentId: warning.departmentId,
            actionTaken,
            notes,
            assignedTo,
            followUpDate
        });

        return res.status(201).json({
            status: "success",
            data: {
                intervention: created.toObject()
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

/**
 * GET /api/v1/admin/early-warnings/:id/interventions
 * Returns all interventions linked to the specified early warning.
 */
const getWarningInterventions = async (req, res, next) => {
    try {
        const warningFilter = buildWarningIdFilter(req.params.id);

        const warning = await EarlyWarning.findOne(
            warningFilter,
            { _id: 0, warningId: 1 }
        ).lean();

        if (!warning) {
            throw createHttpError(`Early warning not found for identifier '${req.params.id}'.`, 404);
        }

        const interventions = await Intervention.find({ warningId: warning.warningId })
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            status: "success",
            data: {
                warningId: warning.warningId,
                total: interventions.length,
                interventions
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

module.exports = {
    getEarlyWarnings,
    getEarlyWarningById,
    updateEarlyWarning,
    createWarningIntervention,
    getWarningInterventions
};
