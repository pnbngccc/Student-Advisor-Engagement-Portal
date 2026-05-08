const express = require("express");
const AppointmentParticipantController = require("../controllers/appointmentParticipantController");
const verifyToken = require("../verifyToken/verifyToken");

const router = express.Router();

router.get(
  "/report-admin",
  AppointmentParticipantController.countStudentAppointmentsWithMentors
);
router.get(
  "/",
  verifyToken,
  AppointmentParticipantController.getStudentHistory
);
router.get(
  "/report-student-participants",
  AppointmentParticipantController.countStudentParticipants
);

router.post(
  "/confirm",
  verifyToken,
  AppointmentParticipantController.confirmParticipation
);

module.exports = router;
