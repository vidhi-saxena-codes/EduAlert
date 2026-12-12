const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
    {
        appointmentId: {
            type: String,
            required: [true, "appointmentId is required"],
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
        reason: {
            type: String,
            required: [true, "Appointment reason is required"],
            trim: true,
            maxlength: 200
        },
        preferredDate: {
            type: Date,
            required: [true, "Preferred date is required"]
        },
        note: {
            type: String,
            trim: true,
            default: "",
            maxlength: 1000
        },
        status: {
            type: String,
            enum: {
                values: ["Pending", "Approved", "Completed", "Rejected", "Cancelled"],
                message: "Status must be Pending, Approved, Completed, Rejected, or Cancelled"
            },
            default: "Pending",
            required: true,
            index: true
        },
        scheduledAt: {
            type: Date,
            default: null
        },
        counsellorName: {
            type: String,
            trim: true,
            default: null,
            maxlength: 120
        },
        adminNote: {
            type: String,
            trim: true,
            default: "",
            maxlength: 1000
        }
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);

appointmentSchema.virtual("student", {
    ref: "Student",
    localField: "studentId",
    foreignField: "studentId",
    justOne: true
});

appointmentSchema.index({ status: 1, preferredDate: 1 });
appointmentSchema.index({ studentId: 1, createdAt: -1 });

module.exports = mongoose.model("Appointment", appointmentSchema);
