require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;

/**
 * Connects to MongoDB first, then starts the Express HTTP server.
 */
const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(`EduAlert backend running in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`);
        });
    } catch (error) {
        console.error("Failed to start server:", error.message);
        process.exit(1);
    }
};

startServer();
