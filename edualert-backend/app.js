const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const adminRoutes = require("./routes/adminRoutes");
const studentRoutes = require("./routes/studentRoutes");
const requestRoutes = require("./routes/requestRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const referralRoutes = require("./routes/referralRoutes");
const earlyWarningRoutes = require("./routes/earlyWarningRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();

// Configure CORS (defaults to all origins in local setup if CORS_ORIGIN is not set)
const corsOrigin = process.env.CORS_ORIGIN;
app.use(
    cors({
        origin: corsOrigin && corsOrigin !== "*" ? corsOrigin.split(",").map(o => o.trim()) : "*",
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"]
    })
);

// Parse incoming JSON and URL-encoded request bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Basic health check endpoint
app.get("/api/health", (req, res) => {
    const isDbConnected = mongoose.connection.readyState === 1;

    res.status(200).json({
        status: "ok",
        service: "edualert-backend",
        environment: process.env.NODE_ENV || "development",
        database: isDbConnected ? "connected" : "disconnected",
        timestamp: new Date().toISOString()
    });
});

// Mount API routes
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/admin/students", studentRoutes);
app.use("/api/v1/admin/requests", requestRoutes);
app.use("/api/v1/admin/appointments", appointmentRoutes);
app.use("/api/v1/admin/referrals", referralRoutes);
app.use("/api/v1/admin/early-warnings", earlyWarningRoutes);
app.use("/api/v1/admin/notifications", notificationRoutes);

// Fallback for unmatched routes
app.use((req, res) => {
    res.status(404).json({
        status: "error",
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error("Unhandled error:", err.message);
    res.status(err.statusCode || 500).json({
        status: "error",
        message: err.message || "Internal server error"
    });
});

module.exports = app;
