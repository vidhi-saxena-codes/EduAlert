const mongoose = require("mongoose");

const teacherReferralSchema = new mongoose.Schema(
    {
        referralId: {
            type: String,
            required: [true, "referralId is required"],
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
        studentName: {
            type: String,
            required: [true, "studentName is required"],
            trim: true,
            maxlength: 120
        },
        teacherName: {
            type: String,
            required: [true, "teacherName is required"],
            trim: true,
            maxlength: 120
        },
        departmentId: {
            type: String,
            required: [true, "departmentId is required"],
            trim: true,
            uppercase: true,
            index: true
        },
        reason: {
            type: String,
            required: [true, "Referral reason is required"],
            trim: true,
            maxlength: 1500
        },
        status: {
            type: String,
            enum: {
                values: ["Pending", "Under Review", "Resolved", "Dismissed"],
                message: "Status must be Pending, Under Review, Resolved, or Dismissed"
            },
            default: "Pending",
            required: true,
            index: true
        }
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);

teacherReferralSchema.virtual("student", {
    ref: "Student",
    localField: "studentId",
    foreignField: "studentId",
    justOne: true
});

teacherReferralSchema.virtual("department", {
    ref: "Department",
    localField: "departmentId",
    foreignField: "departmentId",
    justOne: true
});

teacherReferralSchema.index({ departmentId: 1, status: 1 });
teacherReferralSchema.index({ studentId: 1, createdAt: -1 });

module.exports = mongoose.model("TeacherReferral", teacherReferralSchema);
