const mongoose = require("mongoose");
const { Notification } = require("../models");

const VALID_TARGET_ROLES = [
    "All",
    "Student",
    "University Admin",
    "Department",
    "Teacher"
];

const createHttpError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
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

const normalizeTargetRole = (value, { optional = false } = {}) => {
    if (value === undefined || (optional && value === "")) {
        return undefined;
    }
    if (typeof value !== "string") {
        throw createHttpError(
            `Field 'targetRole' must be one of: ${VALID_TARGET_ROLES.join(", ")}.`,
            400
        );
    }
    const normalized = value.trim().toLowerCase();
    const matched = VALID_TARGET_ROLES.find(role => role.toLowerCase() === normalized);
    if (!matched) {
        throw createHttpError(
            `Field 'targetRole' must be one of: ${VALID_TARGET_ROLES.join(", ")}.`,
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

const normalizeOptionalStudentId = (value, fieldName = "studentId") => {
    if (value === undefined || value === null || value === "") {
        return null;
    }
    if (typeof value !== "string") {
        throw createHttpError(`Parameter '${fieldName}' must be a string.`, 400);
    }
    const trimmed = value.trim().toUpperCase();
    return trimmed || null;
};

const computeIsReadForStudent = (doc, studentId) => {
    if (!studentId || doc.studentId) {
        return Boolean(doc.isRead);
    }
    return (
        Boolean(doc.isRead) ||
        (Array.isArray(doc.readByStudentIds) && doc.readByStudentIds.includes(studentId))
    );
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
    return error;
};

/**
 * GET /api/v1/admin/notifications
 * Lists notifications newest-first with optional targetRole & studentId filters and pagination.
 */
const getNotifications = async (req, res, next) => {
    try {
        const page = parsePositiveIntParam(req.query.page, "page", 1, 1, 100000);
        const limit = parsePositiveIntParam(req.query.limit, "limit", 10, 1, 100);
        const targetRoleFilter = normalizeTargetRole(req.query.targetRole, { optional: true });
        const studentId = normalizeOptionalStudentId(req.query.studentId, "studentId");

        const filter = {};
        if (targetRoleFilter) {
            filter.targetRole = targetRoleFilter;
        }
        if (studentId) {
            filter.$or = [{ studentId: null }, { studentId }];
            filter.dismissedByStudentIds = { $ne: studentId };
        }

        const unreadFilter = studentId
            ? {
                  $and: [
                      filter,
                      {
                          $or: [
                              { studentId: { $ne: null }, isRead: { $ne: true } },
                              {
                                  studentId: null,
                                  isRead: { $ne: true },
                                  readByStudentIds: { $ne: studentId }
                              }
                          ]
                      }
                  ]
              }
            : { ...filter, isRead: { $ne: true } };

        const skip = (page - 1) * limit;

        const [rawNotifications, total, unreadCount] = await Promise.all([
            Notification.find(filter)
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Notification.countDocuments(filter),
            Notification.countDocuments(unreadFilter)
        ]);

        const notifications = rawNotifications.map(n => ({
            ...n,
            category: n.category || "General",
            isRead: computeIsReadForStudent(n, studentId)
        }));

        const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

        return res.status(200).json({
            status: "success",
            data: {
                notifications,
                unreadCount,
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
 * POST /api/v1/admin/notifications
 * Creates a new notification with validation, defaulting targetRole to "All" when omitted.
 */
const createNotification = async (req, res, next) => {
    try {
        const body = req.body;
        if (!body || typeof body !== "object" || Array.isArray(body)) {
            throw createHttpError("Request body must be a JSON object.", 400);
        }

        const title = parseRequiredString(body.title, "title", 200);
        const message = parseRequiredString(body.message, "message", 2000);
        const targetRole = body.targetRole !== undefined
            ? normalizeTargetRole(body.targetRole)
            : "All";

        const created = await Notification.create({
            title,
            message,
            targetRole
        });

        return res.status(201).json({
            status: "success",
            data: {
                notification: created.toObject()
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

/**
 * PATCH /api/v1/admin/notifications/:id/read
 * Updates read status for a single notification without affecting other notifications.
 * Uses per-student tracking on shared broadcast notifications when studentId is provided.
 */
const markNotificationRead = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            throw createHttpError(`Invalid notification ID '${id}'.`, 400);
        }

        const existing = await Notification.findById(id).lean();
        if (!existing) {
            throw createHttpError(`Notification not found for ID '${id}'.`, 404);
        }

        const body = req.body && typeof req.body === "object" ? req.body : {};
        const isRead = typeof body.isRead === "boolean" ? body.isRead : true;
        const studentId = normalizeOptionalStudentId(body.studentId, "studentId");

        let updateOp;
        if (!existing.studentId && studentId) {
            updateOp = isRead
                ? { $addToSet: { readByStudentIds: studentId } }
                : { $pull: { readByStudentIds: studentId }, $set: { isRead: false } };
        } else {
            updateOp = { $set: { isRead } };
            if (studentId) {
                if (isRead) {
                    updateOp.$addToSet = { readByStudentIds: studentId };
                } else {
                    updateOp.$pull = { readByStudentIds: studentId };
                }
            }
        }

        const updated = await Notification.findByIdAndUpdate(id, updateOp, {
            returnDocument: "after"
        }).lean();

        return res.status(200).json({
            status: "success",
            data: {
                notification: {
                    ...updated,
                    category: updated.category || "General",
                    isRead: computeIsReadForStudent(updated, studentId)
                }
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

/**
 * PATCH /api/v1/admin/notifications/mark-all-read
 * Marks all visible notifications as read for a student or role.
 */
const markAllNotificationsRead = async (req, res, next) => {
    try {
        const body = req.body && typeof req.body === "object" ? req.body : {};
        const targetRole = body.targetRole
            ? normalizeTargetRole(body.targetRole)
            : undefined;
        const studentId = normalizeOptionalStudentId(body.studentId, "studentId");

        const roleMatch = targetRole ? targetRole : { $in: ["All", "Student"] };

        if (studentId) {
            const [targetedRes, broadcastRes] = await Promise.all([
                Notification.updateMany(
                    {
                        targetRole: roleMatch,
                        studentId,
                        dismissedByStudentIds: { $ne: studentId },
                        isRead: { $ne: true }
                    },
                    {
                        $set: { isRead: true },
                        $addToSet: { readByStudentIds: studentId }
                    }
                ),
                Notification.updateMany(
                    {
                        targetRole: roleMatch,
                        studentId: null,
                        dismissedByStudentIds: { $ne: studentId }
                    },
                    { $addToSet: { readByStudentIds: studentId } }
                )
            ]);

            return res.status(200).json({
                status: "success",
                data: {
                    modifiedCount:
                        (targetedRes.modifiedCount || 0) + (broadcastRes.modifiedCount || 0)
                }
            });
        }

        const result = await Notification.updateMany(
            { targetRole: roleMatch, isRead: { $ne: true } },
            { $set: { isRead: true } }
        );

        return res.status(200).json({
            status: "success",
            data: {
                modifiedCount: result.modifiedCount || 0
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

/**
 * PATCH /api/v1/admin/notifications/:id/dismiss
 * Dismisses a notification from a student's visible list while preserving the DB record.
 */
const dismissNotification = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            throw createHttpError(`Invalid notification ID '${id}'.`, 400);
        }

        const existing = await Notification.findById(id).lean();
        if (!existing) {
            throw createHttpError(`Notification not found for ID '${id}'.`, 404);
        }

        const body = req.body && typeof req.body === "object" ? req.body : {};
        const studentId =
            normalizeOptionalStudentId(body.studentId, "studentId") ||
            normalizeOptionalStudentId(existing.studentId, "studentId");

        if (!studentId) {
            throw createHttpError("Field 'studentId' is required to dismiss a notification.", 400);
        }

        const updated = await Notification.findByIdAndUpdate(
            id,
            { $addToSet: { dismissedByStudentIds: studentId } },
            { returnDocument: "after" }
        ).lean();

        return res.status(200).json({
            status: "success",
            data: {
                notificationId: updated._id,
                dismissedFor: studentId
            }
        });
    } catch (error) {
        return next(mapPersistenceError(error));
    }
};

module.exports = {
    getNotifications,
    createNotification,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification
};
