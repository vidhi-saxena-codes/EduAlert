const dns = require("dns");
const mongoose = require("mongoose");

/**
 * Connects to MongoDB using the MONGODB_URI environment variable.
 * Exits the process if the connection fails so the server never starts without a database.
 */
const connectDB = async () => {
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
        throw new Error("MONGODB_URI is not defined in environment variables.");
    }

    // On some Windows setups Node's DNS resolver defaults to loopback (127.0.0.1),
    // which rejects SRV lookups needed by mongodb+srv:// Atlas URIs.
    if (mongoUri.startsWith("mongodb+srv://")) {
        const currentDns = dns.getServers();
        const onlyLoopback =
            currentDns.length > 0 &&
            currentDns.every(ip => ip === "127.0.0.1" || ip === "::1");
        if (onlyLoopback) {
            dns.setServers(["8.8.8.8", "1.1.1.1"]);
        }
    }

    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
};

module.exports = connectDB;
