const express = require("express");
const AppointmentsController = require("../controllers/appointmentController");
const verifyToken = require("../verifyToken/verifyToken");

const router = express.Router();
router.get("/", verifyToken, AppointmentsController.getListAppointments);
router.get(
  "/dashboard-stats",
  verifyToken,
  AppointmentsController.getDashboardStatistics
);

router.get(
  "/student-history",
  verifyToken,
  AppointmentsController.getStudentBookingHistory
);
router.get("/:id", AppointmentsController.getListAppointment);
router.get(
  "/student/:id",
  verifyToken,
  AppointmentsController.getAppointmentsByStudent
);
router.post("/", verifyToken, AppointmentsController.addAppointment);
router.put("/:id", verifyToken, AppointmentsController.updateAppointment);
router.put(
  "/mark-joined/:id",
  verifyToken,
  AppointmentsController.markMeetingJoined
);

router.patch(
  "/:id/reschedule",
  verifyToken,
  AppointmentsController.rescheduleAppointment
);

module.exports = router;
