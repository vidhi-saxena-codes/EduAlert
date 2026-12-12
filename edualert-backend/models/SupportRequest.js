const mongoose = require("mongoose");

const supportRequestSchema = new mongoose.Schema(
    {
        requestId: {
            type: String,
            required: [true, "requestId is required"],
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
        departmentId: {
            type: String,
            required: [true, "departmentId is required"],
            trim: true,
            uppercase: true,
            index: true
        },
        category: {
            type: String,
            required: [true, "Category is required"],
            trim: true,
            maxlength: 100
        },
        title: {
            type: String,
            required: [true, "Title is required"],
            trim: true,
            maxlength: 200
        },
        description: {
            type: String,
            required: [true, "Description is required"],
            trim: true,
            maxlength: 2000
        },
        priority: {
            type: String,
            enum: {
                values: ["Normal", "High", "Urgent"],
                message: "Priority must be Normal, High, or Urgent"
            },
            default: "Normal",
            required: true
        },
        status: {
            type: String,
            enum: {
                values: ["Pending", "In Progress", "Resolved"],
                message: "Status must be Pending, In Progress, or Resolved"
            },
            default: "Pending",
            required: true,
            index: true
        },
        assignedTo: {
            type: String,
            trim: true,
            default: null
        },
        resolutionNote: {
            type: String,
            trim: true,
            default: "",
            maxlength: 2000
        }
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);

supportRequestSchema.virtual("student", {
    ref: "Student",
    localField: "studentId",
    foreignField: "studentId",
    justOne: true
});

supportRequestSchema.virtual("department", {
    ref: "Department",
    localField: "departmentId",
    foreignField: "departmentId",
    justOne: true
});

supportRequestSchema.index({ status: 1, priority: 1 });
supportRequestSchema.index({ departmentId: 1, status: 1 });
supportRequestSchema.index({ studentId: 1, createdAt: -1 });

module.exports = mongoose.model("SupportRequest", supportRequestSchema);
