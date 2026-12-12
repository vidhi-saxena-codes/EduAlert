const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Notification title is required"],
            trim: true,
            maxlength: 200
        },
        message: {
            type: String,
            required: [true, "Notification message is required"],
            trim: true,
            maxlength: 2000
        },
        targetRole: {
            type: String,
            enum: {
                values: ["All", "Student", "University Admin", "Department", "Teacher"],
                message: "targetRole must be All, Student, University Admin, Department, or Teacher"
            },
            default: "All",
            required: true,
            index: true
        },
        studentId: {
            type: String,
            trim: true,
            uppercase: true,
            default: null,
            index: true
        },
        warningId: {
            type: String,
            trim: true,
            uppercase: true,
            default: null,
            index: true
        },
        category: {
            type: String,
            enum: ["General", "Attendance", "Academics"],
            default: "General"
        },
        severity: {
            type: String,
            enum: ["Low", "Medium", "High", null],
            default: null
        },
        isRead: {
            type: Boolean,
            default: false,
            index: true
        },
        readByStudentIds: {
            type: [String],
            default: []
        },
        dismissedByStudentIds: {
            type: [String],
            default: []
        },
        actionUrl: {
            type: String,
            trim: true,
            default: null,
            maxlength: 200
        }
    },
    {
        timestamps: {
            createdAt: true,
            updatedAt: false
        }
    }
);

notificationSchema.index({ targetRole: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
