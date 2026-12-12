const mongoose = require("mongoose");

const interventionSchema = new mongoose.Schema(
    {
        interventionId: {
            type: String,
            required: [true, "interventionId is required"],
            unique: true,
            trim: true,
            uppercase: true
        },
        warningId: {
            type: String,
            required: [true, "warningId is required"],
            trim: true,
            uppercase: true,
            index: true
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
        actionTaken: {
            type: String,
            required: [true, "actionTaken is required"],
            trim: true,
            maxlength: 500
        },
        notes: {
            type: String,
            trim: true,
            default: "",
            maxlength: 2000
        },
        assignedTo: {
            type: String,
            required: [true, "assignedTo is required"],
            trim: true,
            maxlength: 120
        },
        followUpDate: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);

interventionSchema.virtual("warning", {
    ref: "EarlyWarning",
    localField: "warningId",
    foreignField: "warningId",
    justOne: true
});

interventionSchema.virtual("student", {
    ref: "Student",
    localField: "studentId",
    foreignField: "studentId",
    justOne: true
});

interventionSchema.virtual("department", {
    ref: "Department",
    localField: "departmentId",
    foreignField: "departmentId",
    justOne: true
});

interventionSchema.index({ warningId: 1, createdAt: -1 });
interventionSchema.index({ studentId: 1, createdAt: -1 });
interventionSchema.index({ departmentId: 1, followUpDate: 1 });

module.exports = mongoose.model("Intervention", interventionSchema);
