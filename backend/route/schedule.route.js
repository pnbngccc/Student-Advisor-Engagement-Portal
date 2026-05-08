const express = require("express");
const SchedulesController = require("../controllers/scheduleController");
const verifyToken = require("../verifyToken/verifyToken");

const router = express.Router();

router.get("/", SchedulesController.getListSchedules);
router.get("/mentor/:id", SchedulesController.getSchedulesWithStatusByMentorId);
router.get("/search-available", SchedulesController.findAvailableMentors);
router.get("/:id", SchedulesController.getSchedulesByMentorId);

router.post("/", verifyToken, SchedulesController.addSchedule);
router.put("/:id", verifyToken, SchedulesController.updateSchedule);

router.delete("/:id", verifyToken, SchedulesController.deleteSchedule);

module.exports = router;
