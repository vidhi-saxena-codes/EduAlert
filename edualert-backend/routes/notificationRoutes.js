const express = require("express");
const {
    getNotifications,
    createNotification,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification
} = require("../controllers/notificationController");

const router = express.Router();

router.get("/", getNotifications);
router.post("/", createNotification);
router.patch("/mark-all-read", markAllNotificationsRead);
router.patch("/:id/read", markNotificationRead);
router.patch("/:id/dismiss", dismissNotification);

module.exports = router;
