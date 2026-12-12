const mongoose = require("mongoose");

const earlyWarningSchema = new mongoose.Schema(
    {
        warningId: {
            type: String,
            required: [true, "warningId is required"],
            unique: true,
            trim: true,
            uppercase: true
        },
        studentId: {
            type: String,
            required: [true, "studentId is required"],
            trim: true,
            uppercase: true,
            index: true
        },
        departmentId: {
            type: String,
            required: [true, "departmentId is required"],
            trim: true,
            uppercase: true,
            index: true
        },
        riskLevel: {
            type: String,
            enum: {
                values: ["Low", "Medium", "High"],
                message: "riskLevel must be Low, Medium, or High"
            },
            required: [true, "riskLevel is required"],
            index: true
        },
        reasons: {
            type: [
                {
                    type: String,
                    trim: true
                }
            ],
            required: [true, "At least one warning reason is required"],
            validate: {
                validator: arr => Array.isArray(arr) && arr.length > 0,
                message: "Reasons array must contain at least one reason"
            }
        },
        status: {
            type: String,
            enum: {
                values: ["Active", "Acknowledged", "Resolved", "Dismissed"],
                message: "Status must be Active, Acknowledged, Resolved, or Dismissed"
            },
            default: "Active",
            required: true,
            index: true
        },
        category: {
            type: String,
            enum: ["General", "Attendance", "Academics"],
            default: "General"
        },
        currentValue: {
            type: Number,
            default: null
        },
        baselineAverage: {
            type: Number,
            default: null
        },
        summary: {
            type: String,
            trim: true,
            default: null,
            maxlength: 500
        }
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);

earlyWarningSchema.virtual("student", {
    ref: "Student",
    localField: "studentId",
    foreignField: "studentId",
    justOne: true
});

earlyWarningSchema.virtual("department", {
    ref: "Department",
    localField: "departmentId",
    foreignField: "departmentId",
    justOne: true
});

earlyWarningSchema.index({ status: 1, riskLevel: 1 });
earlyWarningSchema.index({ departmentId: 1, status: 1 });
earlyWarningSchema.index({ studentId: 1, status: 1 });

module.exports = mongoose.model("EarlyWarning", earlyWarningSchema);
