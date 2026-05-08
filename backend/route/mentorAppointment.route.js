const express = require("express");
const mentorAppointmentsController = require("../controllers/mentorAppointmentController");
const verifyToken = require("../verifyToken/verifyToken");

const router = express.Router();
router.get(
  "/mentor",
  verifyToken,
  mentorAppointmentsController.getAppointmentsForMentor
);
router.get(
  "/mentor-session",
  verifyToken,
  mentorAppointmentsController.getAppointmentsSessionForMentor
);
router.get(
  "/report",
  verifyToken,
  mentorAppointmentsController.getTotalAppointmentsForMentor
);

router.get(
  "/report-mentor-sessions",
  mentorAppointmentsController.countMentorSessions
);
router.get(
  "/report/weekly",
  verifyToken,
  mentorAppointmentsController.getWeeklyMentorSessions
);

router.get(
  "/report/monthly",
  verifyToken,
  mentorAppointmentsController.getMonthlyMentorSessions
);
router.get(
  "/mentor-history",
  verifyToken,
  mentorAppointmentsController.getMentorSessionHistory
);
router.get(
  "/report/work-time-all",
  verifyToken,
  mentorAppointmentsController.getAllMentorsWorkTimeReport
);

router.get(
  "/report/work-time",
  verifyToken,
  mentorAppointmentsController.getMentorWorkTime
);
module.exports = router;
