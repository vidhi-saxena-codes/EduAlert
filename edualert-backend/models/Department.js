const mongoose = require("mongoose");

const departmentSchema = new mongoose.Schema(
    {
        departmentId: {
            type: String,
            required: [true, "departmentId is required"],
            unique: true,
            trim: true,
            uppercase: true
        },
        name: {
            type: String,
            required: [true, "Department name is required"],
            unique: true,
            trim: true,
            maxlength: 120
        },
        description: {
            type: String,
            required: [true, "Department description is required"],
            trim: true,
            maxlength: 500
        },
        icon: {
            type: String,
            trim: true,
            default: "🏢",
            maxlength: 32
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Department", departmentSchema);
