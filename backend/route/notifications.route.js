const express = require("express");
const verifyToken = require("../verifyToken/verifyToken");
const NotificationController = require("../controllers/notificationController");

const router = express.Router();
router.get("/", NotificationController.getListNotifications);
router.get("/:id", NotificationController.getListNotification);

router.put("/:id", verifyToken, NotificationController.markAsRead);
module.exports = router;
