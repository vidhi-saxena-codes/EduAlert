const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
    {
        studentId: {
            type: String,
            required: [true, "studentId is required"],
            unique: true,
            trim: true,
            uppercase: true
        },
        name: {
            type: String,
            required: [true, "Student name is required"],
            trim: true,
            minlength: 2,
            maxlength: 120
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            trim: true,
            lowercase: true,
            match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"]
        },
        course: {
            type: String,
            required: [true, "Course is required"],
            trim: true,
            maxlength: 120
        },
        semester: {
            type: Number,
            required: [true, "Semester is required"],
            min: [1, "Semester must be at least 1"],
            max: [12, "Semester cannot exceed 12"]
        },
        departmentId: {
            type: String,
            required: [true, "departmentId is required"],
            trim: true,
            uppercase: true,
            index: true
        },
        attendancePercentage: {
            type: Number,
            required: [true, "Attendance percentage is required"],
            min: [0, "Attendance percentage cannot be negative"],
            max: [100, "Attendance percentage cannot exceed 100"],
            default: 100
        },
        marksPercentage: {
            type: Number,
            required: [true, "Marks percentage is required"],
            min: [0, "Marks percentage cannot be negative"],
            max: [100, "Marks percentage cannot exceed 100"],
            default: 0
        },
        cgpa: {
            type: Number,
            min: [0, "CGPA cannot be negative"],
            max: [10, "CGPA cannot exceed 10"],
            default: null
        },
        attendanceHistory: {
            type: [
                new mongoose.Schema(
                    {
                        month: { type: String, required: true, trim: true, maxlength: 40 },
                        percentage: { type: Number, required: true, min: 0, max: 100 }
                    },
                    { _id: false }
                )
            ],
            default: []
        },
        academicHistory: {
            type: [
                new mongoose.Schema(
                    {
                        term: { type: String, required: true, trim: true, maxlength: 40 },
                        marksPercentage: { type: Number, required: true, min: 0, max: 100 },
                        sgpa: { type: Number, min: 0, max: 10, default: null }
                    },
                    { _id: false }
                )
            ],
            default: []
        }
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);

// Virtual reference to Department using consistent departmentId string
studentSchema.virtual("department", {
    ref: "Department",
    localField: "departmentId",
    foreignField: "departmentId",
    justOne: true
});

studentSchema.index({ attendancePercentage: 1, marksPercentage: 1 });

module.exports = mongoose.model("Student", studentSchema);
