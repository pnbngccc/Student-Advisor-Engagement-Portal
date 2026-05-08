const {
  AppointmentParticipants,
  Students,
  Appointments,
  Connections,
  User,
  Feedbacks,
  Mentors,
} = require("../model");
const { createNotification } = require("../service/notificationService");
const { logAction } = require("../service/auditlog");

const { Op } = require("sequelize");

const confirmParticipation = async (req, res) => {
  try {
    const { appointmentId } = req.body;

    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Chỉ sinh viên mới có thể xác nhận tham gia.",
      });
    }

    const student = await Students.findOne({
      where: { userId: req.user.id },
      include: [{ model: User, as: "user" }],
    });
    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy sinh viên." });
    }

    const participant = await AppointmentParticipants.findOne({
      where: { appointmentId, studentId: student.id },
      include: [
        {
          model: Appointments,
          as: "appointment",
          include: [{ model: User, as: "creator" }],
        },
      ],
    });

    if (!participant) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền xác nhận buổi cố vấn này.",
      });
    }

    const appointment = participant.appointment;

    if (!appointment) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy buổi cố vấn." });
    }

    if (participant.status === "confirmed") {
      return res.status(409).json({
        success: false,
        message: "Bạn đã xác nhận tham gia buổi này rồi.",
      });
    }

    if (
      appointment.status === "cancelled" ||
      new Date(appointment.appointment_time) < new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "Buổi cố vấn đã hết hạn hoặc bị hủy, không thể xác nhận.",
      });
    }

    const existingFeedback = await Feedbacks.findOne({
      where: { participantId: participant.id },
    });
    if (existingFeedback) {
      return res.status(400).json({
        success: false,
        message: "Buổi cố vấn đã được đánh giá, không thể xác nhận lại.",
      });
    }

    participant.status = "confirmed";
    await participant.save();

    await logAction(
      req,
      "Xác nhận tham gia buổi cố vấn",
      `Sinh viên ${student.user.fullname} đã xác nhận tham gia buổi cố vấn ${appointment.topic} (ID: ${appointment.id})`
    );

    await createNotification(
      appointment.creator.id,
      `Sinh viên ${student.user.fullname} đã xác nhận tham gia buổi cố vấn "${appointment.topic}".`,
      "status_update",
      appointment.id,
      req.io
    );

    return res.json({
      success: true,
      message: "Xác nhận tham gia thành công!",
    });
  } catch (err) {
    console.error("Error confirmParticipation:", err);
    return res.status(500).json({
      success: false,
      message: "Lỗi hệ thống. " + err.message,
    });
  }
};

const countStudentParticipants = async (req, res) => {
  try {
    const total = await AppointmentParticipants.count({
      where: { status: "confirmed" },
    });
    res.json({ success: true, total });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
const countStudentAppointmentsWithMentors = async (req, res) => {
  try {
    // Chỉ đếm loại lịch "student_request" (SV đặt lịch)
    const total = await Appointments.count({
      where: { type: "student_request" },
      include: [
        {
          model: Connections,
          as: "connection",
          required: true,
          include: [
            {
              model: Students,
              as: "student",
              include: [{ model: User, as: "user" }],
            },
            {
              model: Mentors,
              as: "mentor",
              include: [{ model: User, as: "user" }],
            },
          ],
        },
      ],
    });

    return res.status(200).json({
      success: true,
      total,
    });
  } catch (error) {
    console.error("Error counting student appointments with mentors:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to count student appointments with mentors.",
      error: error.message,
    });
  }
};

const getStudentHistory = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const student = await Students.findOne({ where: { userId: req.user.id } });

    const participants = await AppointmentParticipants.findAll({
      where: {
        studentId: student.id,
        status: ["confirmed", "pending"],
      },
      include: [
        {
          model: Appointments,
          as: "appointment",
          where: { type: "mentor_session" },
          attributes: [
            "id",
            "appointment_time",
            "topic",
            "location",
            "method",
            "meetingLink",
            "note",
            "status",
            "type",
            "summary",
            "issueStudent",
          ],
          include: [
            {
              model: Connections,
              as: "connection",
              include: [
                {
                  model: Mentors,
                  as: "mentor",
                  include: [
                    {
                      model: User,
                      as: "user",
                      attributes: ["fullname", "username"],
                    },
                  ],
                },
              ],
            },
            {
              model: User,
              as: "creator",
              attributes: ["fullname", "username"],
            },
            {
              model: Feedbacks,
              as: "feedbacks",
              where: { type: "mentor_to_student" },
              required: false,
              attributes: ["evaluation", "note", "participantId"],
            },
          ],
        },
      ],
      order: [["appointment", "appointment_time", "DESC"]],
    });

    return res.json({ success: true, participants });
  } catch (err) {
    console.error("Error getStudentHistory:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  confirmParticipation,
  countStudentParticipants,
  countStudentAppointmentsWithMentors,
  getStudentHistory,
};
