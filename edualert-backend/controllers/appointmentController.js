const crypto = require("crypto");
const mongoose = require("mongoose");
const { Appointment, Student } = require("../models");

const VALID_STATUSES = ["Pending", "Approved", "Completed", "Rejected", "Cancelled"];
const VALID_SORT_FIELDS = ["preferredDate", "createdAt"];
const VALID_SORT_ORDERS = ["asc", "desc"];

const CUSTOM_ID_PATTERN = /^[A-Za-z0-9_-]{2,40}$/;
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;
const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const UPDATABLE_FIELDS = ["status", "counsellorName", "scheduledAt", "adminNote"];

const STUDENT_POPULATE = {
    path: "student",
    select: "-_id studentId name email course semester departmentId attendancePercentage marksPercentage"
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

/**
 * Validates and parses a date value (ISO timestamp or YYYY-MM-DD string).
 * Rejects non-date types, empty strings, and invalid calendar dates like 2026-02-30.
 */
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

const buildAppointmentIdFilter = (rawId) => {
    if (typeof rawId !== "string" || rawId.trim() === "") {
        throw createHttpError("Appointment ID is required.", 400);
    }
    const id = rawId.trim();
    if (OBJECT_ID_PATTERN.test(id) && mongoose.isValidObjectId(id)) {
        return { _id: id };
    }
    if (CUSTOM_ID_PATTERN.test(id)) {
        return { appointmentId: id.toUpperCase() };
    }
    throw createHttpError(`Invalid appointment ID format: '${id}'.`, 400);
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

const generateAppointmentId = () => {
    const randomSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `APT-${Date.now()}-${randomSuffix}`;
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
        return createHttpError(`An appointment with the same ${fieldLabel} already exists.`, 409);
    }
    return error;
};

/**
 * GET /api/v1/admin/appointments
 * Lists appointments with search, status & date filtering, sorting by preferredDate or createdAt,
 * pagination, and populated student details.
 */
const getAppointments = async (req, res, next) => {
    try {
        const page = parsePositiveIntParam(req.query.page, "page", 1, 1, 100000);
        const limit = parsePositiveIntParam(req.query.limit, "limit", 10, 1, 100);

        const statusFilter = normalizeEnumValue(req.query.status, "status", VALID_STATUSES, { optional: true });
        const sortBy = normalizeEnumValue(req.query.sortBy, "sortBy", VALID_SORT_FIELDS, { optional: true }) || "createdAt";
        const rawOrder = req.query.order !== undefined ? req.query.order : req.query.sortOrder;
        const order = normalizeEnumValue(rawOrder, "order", VALID_SORT_ORDERS, { optional: true }) || "desc";

        if (req.query.search !== undefined && typeof req.query.search !== "string") {
            throw createHttpError("Query parameter 'search' must be a string.", 400);
        }
        const search = req.query.search ? req.query.search.trim() : "";

        const andConditions = [];

        if (statusFilter) {
            andConditions.push({ status: statusFilter });
        }

        if (req.query.date !== undefined && req.query.date !== "") {
            if (typeof req.query.date !== "string") {
                throw createHttpError("Query parameter 'date' must be a valid date string.", 400);
            }
            const parsedDate = parseValidDate(req.query.date, "date");
            const startOfDay = new Date(
                Date.UTC(parsedDate.getUTCFullYear(), parsedDate.getUTCMonth(), parsedDate.getUTCDate(), 0, 0, 0, 0)
            );
            const endOfDay = new Date(
                Date.UTC(parsedDate.getUTCFullYear(), parsedDate.getUTCMonth(), parsedDate.getUTCDate(), 23, 59, 59, 999)
            );
            andConditions.push({
                $or: [
                    { preferredDate: { $gte: startOfDay, $lte: endOfDay } },
                    { scheduledAt: { $gte: startOfDay, $lte: endOfDay } }
                ]
            });
        }

        if (search) {
            const searchRegex = new RegExp(escapeRegex(search), "i");
            andConditions.push({
                $or: [
                    { appointmentId: searchRegex },
                    { studentName: searchRegex },
                    { studentId: searchRegex }
                ]
            });
        }

        const filter = andConditions.length > 0 ? { $and: andConditions } : {};
        const sortDirection = order === "asc" ? 1 : -1;
        const skip = (page - 1) * limit;

        const [appointments, total] = await Promise.all([
            Appointment.find(filter)
                .sort({ [sortBy]: sortDirection, _id: sortDirection })
                .skip(skip)
                .limit(limit)
                .populate(STUDENT_POPULATE)
                .lean(),
            Appointment.countDocuments(filter)
        ]);

        const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

        return res.status(200).json({
            status: "success",
            data: {
                appointments,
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
 * GET /api/v1/admin/appointments/:id
 * Returns complete appointment and student details.
 */
const getAppointmentById = async (req, res, next) => {
    try {
        const filter = buildAppointmentIdFilter(req.params.id);

        const appointment = await Appointment.findOne(filter)
            .populate(STUDENT_POPULATE)
            .lean();

        if (!appointment) {
            throw createHttpError(`Appointment not found for identifier '${req.params.id}'.`, 404);
        }

        return res.status(200).json({
            status: "success",
            data: {
                appointment,
                student: appointment.student || null
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

/**
 * POST /api/v1/admin/appointments
 * Creates an appointment request with validation and student reference resolution.
 */
const createAppointment = async (req, res, next) => {
    try {
        const body = req.body;
        if (!body || typeof body !== "object" || Array.isArray(body)) {
            throw createHttpError("Request body must be a JSON object.", 400);
        }

        if (body.studentId === undefined) {
            throw createHttpError("Field 'studentId' is required.", 400);
        }
        if (body.preferredDate === undefined) {
            throw createHttpError("Field 'preferredDate' is required.", 400);
        }

        const student = await resolveStudentReference(body.studentId);

        let appointmentId;
        if (body.appointmentId !== undefined) {
            const rawApptId = parseRequiredString(body.appointmentId, "appointmentId", 40).toUpperCase();
            if (!CUSTOM_ID_PATTERN.test(rawApptId)) {
                throw createHttpError(
                    "Field 'appointmentId' must be 2-40 characters using letters, numbers, hyphens, or underscores.",
                    400
                );
            }
            appointmentId = rawApptId;
        } else {
            appointmentId = generateAppointmentId();
        }

        const studentName = body.studentName !== undefined
            ? parseRequiredString(body.studentName, "studentName", 120)
            : student.name;

        const reason = parseRequiredString(body.reason, "reason", 200);
        const preferredDate = parseValidDate(body.preferredDate, "preferredDate");

        const note = body.note !== undefined
            ? parseOptionalString(body.note, "note", 1000)
            : "";

        const status = body.status !== undefined
            ? normalizeEnumValue(body.status, "status", VALID_STATUSES)
            : "Pending";

        let scheduledAt = null;
        if (body.scheduledAt !== undefined && body.scheduledAt !== null) {
            scheduledAt = parseValidDate(body.scheduledAt, "scheduledAt");
        }

        let counsellorName = null;
        if (body.counsellorName !== undefined && body.counsellorName !== null) {
            const trimmed = parseOptionalString(body.counsellorName, "counsellorName", 120);
            counsellorName = trimmed === "" ? null : trimmed;
        }

        const adminNote = body.adminNote !== undefined
            ? parseOptionalString(body.adminNote, "adminNote", 1000)
            : "";

        const created = await Appointment.create({
            appointmentId,
            studentId: student.studentId,
            studentName,
            reason,
            preferredDate,
            note,
            status,
            scheduledAt,
            counsellorName,
            adminNote
        });

        const populated = await Appointment.findById(created._id)
            .populate(STUDENT_POPULATE)
            .lean();

        return res.status(201).json({
            status: "success",
            data: {
                appointment: populated
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

/**
 * PATCH /api/v1/admin/appointments/:id
 * Updates status, counsellorName, scheduledAt, and/or adminNote with validation.
 */
const updateAppointment = async (req, res, next) => {
    try {
        const filter = buildAppointmentIdFilter(req.params.id);
        const body = req.body;

        if (!body || typeof body !== "object" || Array.isArray(body)) {
            throw createHttpError("Request body must be a JSON object.", 400);
        }

        const updates = {};

        if (body.status !== undefined) {
            updates.status = normalizeEnumValue(body.status, "status", VALID_STATUSES);
        }

        if (body.counsellorName !== undefined) {
            if (body.counsellorName === null) {
                updates.counsellorName = null;
            } else {
                const trimmed = parseOptionalString(body.counsellorName, "counsellorName", 120);
                updates.counsellorName = trimmed === "" ? null : trimmed;
            }
        }

        if (body.scheduledAt !== undefined) {
            updates.scheduledAt = body.scheduledAt === null
                ? null
                : parseValidDate(body.scheduledAt, "scheduledAt");
        }

        if (body.adminNote !== undefined) {
            updates.adminNote = parseOptionalString(body.adminNote, "adminNote", 1000);
        }

        if (Object.keys(updates).length === 0) {
            throw createHttpError(
                `At least one updatable field (${UPDATABLE_FIELDS.join(", ")}) must be provided.`,
                400
            );
        }

        const updated = await Appointment.findOneAndUpdate(
            filter,
            { $set: updates },
            {
                returnDocument: "after",
                runValidators: true,
                context: "query"
            }
        )
            .populate(STUDENT_POPULATE)
            .lean();

        if (!updated) {
            throw createHttpError(`Appointment not found for identifier '${req.params.id}'.`, 404);
        }

        return res.status(200).json({
            status: "success",
            data: {
                appointment: updated
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

module.exports = {
    getAppointments,
    getAppointmentById,
    createAppointment,
    updateAppointment
};
