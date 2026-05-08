const {
  Connections,
  Feedbacks,
  Students,
  Mentors,
  User,
  Appointments,
  AppointmentParticipants,
  Schedules,
} = require("../model");
const { createNotification } = require("../service/notificationService");
const { logAction } = require("../service/auditlog");
const { Op } = require("sequelize");

// Lấy danh sách feedback của user (student hoặc mentor)

const getListFeedbacks = async (req, res) => {
  try {
    const feedbacks = await Feedbacks.findAll({
      include: [
        {
          model: AppointmentParticipants,
          as: "participant",
          include: [
            {
              model: Students,
              as: "student",
              include: [
                { model: User, as: "user", attributes: ["fullname", "email"] },
              ],
            },
          ],
        },
        {
          model: Mentors,
          as: "mentor",
          include: [
            { model: User, as: "user", attributes: ["fullname", "email"] },
          ],
        },
        {
          model: Appointments,
          as: "appointment",
          include: [
            {
              model: require("../model").Connections,
              as: "connection",
              include: [
                {
                  model: Mentors,
                  as: "mentor",
                  include: [{ model: User, as: "user" }],
                },
              ],
            },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    console.log("All feedbacks fetched:", feedbacks.length);
    res.json({ success: true, data: feedbacks });
  } catch (err) {
    console.error("Error fetching all feedbacks:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const getFeedbacksByUser = async (req, res) => {
  try {
    let whereClause = {};

    if (req.user.role === "student") {
      const student = await Students.findOne({
        where: { userId: req.user.id },
      });
      if (!student)
        return res
          .status(404)
          .json({ success: false, message: "Student not found" });

      //  Lấy danh sách ID khi student là người tham gia (mentor_session)
      const participants = await AppointmentParticipants.findAll({
        where: { studentId: student.id },
        attributes: ["id"],
        raw: true,
      });
      const participantIds = participants.map((p) => p.id);

      //  Lấy danh sách ID các cuộc hẹn do student tự tạo (student_request)

      const myRequests = await Appointments.findAll({
        where: {
          userId: req.user.id,
          type: "student_request",
        },
        attributes: ["id"],
        raw: true,
      });
      const myRequestIds = myRequests.map((a) => a.id);

      whereClause = {
        [Op.or]: [
          {
            participantId: {
              [Op.in]: participantIds.length ? participantIds : [-1],
            },
          },

          {
            appointmentId: {
              [Op.in]: myRequestIds.length ? myRequestIds : [-1],
            },
          },
        ],
      };
    } else if (req.user.role === "mentor") {
      const mentor = await Mentors.findOne({ where: { userId: req.user.id } });
      if (!mentor)
        return res
          .status(404)
          .json({ success: false, message: "Mentor not found" });

      whereClause.mentorId = mentor.id;
    } else {
      return res.status(403).json({
        success: false,
        message: "Chỉ student hoặc mentor được phép truy cập",
      });
    }

    const feedbacks = await Feedbacks.findAll({
      where: whereClause,
      include: [
        {
          model: AppointmentParticipants,
          as: "participant",
          required: false,
          include: [
            {
              model: Students,
              as: "student",
              include: [
                {
                  model: User,
                  as: "user",
                  attributes: ["fullname", "email", "avatar"],
                },
              ],
            },
          ],
        },
        {
          model: Mentors,
          as: "mentor",
          include: [
            {
              model: User,
              as: "user",
              attributes: ["fullname", "email", "avatar"],
            },
          ],
        },
        {
          model: Appointments,
          as: "appointment",
          required: true,
          include: [
            {
              model: Connections,
              as: "connection",
              required: false,
              include: [
                {
                  model: Mentors,
                  as: "mentor",
                  include: [
                    { model: User, as: "user", attributes: ["fullname"] },
                  ],
                },
              ],
            },
            {
              model: Schedules,
              as: "schedule",
              required: false,
              include: [
                {
                  model: Mentors,
                  as: "mentor",
                  include: [
                    { model: User, as: "user", attributes: ["fullname"] },
                  ],
                },
              ],
            },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    console.log(`${req.user.role} fetched ${feedbacks.length} feedbacks`);
    res.json({ success: true, data: feedbacks });
  } catch (err) {
    console.error("Error fetching user feedbacks:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};
const getListFeedback = async (req, res) => {
  const { id } = req.params; // id = appointmentId

  try {
    const feedbacks = await Feedbacks.findAll({
      where: { appointmentId: id },
      include: [
        {
          model: AppointmentParticipants,
          as: "participant",
          include: [
            {
              model: Students,
              as: "student",
              include: [{ model: User, as: "user", attributes: ["fullname"] }],
            },
          ],
        },
        {
          model: Mentors,
          as: "mentor",
          include: [{ model: User, as: "user", attributes: ["fullname"] }],
        },
        {
          model: Appointments,
          as: "appointment",
          attributes: ["topic"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    res.json({ success: true, data: feedbacks });
  } catch (err) {
    console.error("Error fetching feedback:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const addFeedback = async (req, res) => {
  try {
    const { appointmentId, type, evaluation, note, rating, participantId } =
      req.body;

    if (req.user.role === "student" && type !== "student_to_mentor") {
      return res.status(403).json({
        success: false,
        message: "Students can only send feedback to mentor",
      });
    }
    if (req.user.role === "mentor" && type !== "mentor_to_student") {
      return res.status(403).json({
        success: false,
        message: "Mentors can only send feedback to student",
      });
    }

    const appointment = await Appointments.findByPk(appointmentId, {
      include: [
        {
          model: Connections,
          as: "connection",
          required: false,
          include: [
            {
              model: Mentors,
              as: "mentor",
              include: [{ model: User, as: "user" }],
            },
          ],
        },
        {
          model: Schedules,
          as: "schedule",
          include: [
            {
              model: Mentors,
              as: "mentor",
              include: [{ model: User, as: "user" }],
            },
          ],
        },
      ],
    });

    if (!appointment) {
      return res
        .status(404)
        .json({ success: false, message: "Appointment not found" });
    }

    let mentor = null;
    let student = null;
    let feedbackParticipantId = null;

    // TÌM MENTOR
    if (appointment.type === "mentor_session") {
      if (appointment.connection && appointment.connection.mentor) {
        mentor = appointment.connection.mentor;
      }
    } else if (appointment.type === "student_request") {
      if (appointment.schedule && appointment.schedule.mentor) {
        mentor = appointment.schedule.mentor;
      }
    }

    if (!mentor) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy thông tin Mentor.",
      });
    }

    // TÌM STUDENT
    if (appointment.type === "student_request") {
      // Với student_request: Student chính là người tạo lịch (userId trong Appointment)
      // Bỏ qua participantId gửi từ client
      student = await Students.findOne({
        where: { userId: appointment.userId },
        include: [{ model: User, as: "user" }],
      });
      feedbackParticipantId = null;
    } else {
      // Với mentor_session: Tìm qua bảng AppointmentParticipants
      const participant = await AppointmentParticipants.findOne({
        where: { id: participantId },
        include: [{ model: Students, as: "student", include: ["user"] }],
      });

      if (!participant || !participant.student) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy sinh viên tham gia.",
        });
      }
      student = participant.student;
      feedbackParticipantId = participant.id;
    }

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Không xác định được sinh viên." });
    }

    if (req.user.role === "student") {
      const currentStudent = await Students.findOne({
        where: { userId: req.user.id },
      });
      if (!currentStudent || currentStudent.id !== student.id) {
        return res
          .status(403)
          .json({ message: "Bạn không tham gia buổi này." });
      }
    } else if (req.user.role === "mentor") {
      const currentMentor = await Mentors.findOne({
        where: { userId: req.user.id },
      });
      if (!currentMentor || currentMentor.id !== mentor.id) {
        return res
          .status(403)
          .json({ message: "Bạn không phải cố vấn buổi này." });
      }
    }

    const existing = await Feedbacks.findOne({
      where: {
        appointmentId,
        mentorId: mentor.id,
        type,

        participantId: feedbackParticipantId,
      },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Bạn đã thực hiện đánh giá cho buổi này rồi.",
      });
    }

    const feedback = await Feedbacks.create({
      appointmentId,
      participantId: feedbackParticipantId,
      mentorId: mentor.id,
      type,
      evaluation: type === "mentor_to_student" ? evaluation : null,
      rating: type === "student_to_mentor" ? rating : null,
      note: note || "",
    });

    await logAction(
      req,
      "Thêm đánh giá",
      `Người dùng (ID: ${req.user.id}) đánh giá ${feedback.id} lịch hẹn ${appointmentId}`
    );

    if (type === "student_to_mentor") {
      await createNotification(
        mentor.userId,
        `Bạn nhận được phản hồi từ sinh viên ${student.user.fullname}`,
        "status_update",
        appointmentId,
        req.io
      );
    } else if (type === "mentor_to_student") {
      await createNotification(
        student.userId,
        `Bạn nhận được đánh giá từ cố vấn ${mentor.user.fullname}`,
        "status_update",
        appointmentId,
        req.io
      );
    }

    return res.status(201).json({ success: true, data: feedback });
  } catch (err) {
    console.error("Error adding feedback:", err);
    return res
      .status(500)
      .json({ success: false, message: err.message || "Server error" });
  }
};
const updateFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const { evaluation, note, rating } = req.body;

    const feedback = await Feedbacks.findByPk(id);
    if (!feedback)
      return res
        .status(404)
        .json({ success: false, message: "Feedback not found" });

    if (req.user.role === "mentor" && feedback.type === "mentor_to_student") {
      feedback.evaluation = evaluation || feedback.evaluation;
      feedback.note = note || feedback.note;
    } else if (
      req.user.role === "student" &&
      feedback.type === "student_to_mentor"
    ) {
      feedback.note = note || feedback.note;
      feedback.rating = rating || feedback.rating;
    } else {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this feedback",
      });
    }

    await feedback.save();

    await logAction(
      req,
      "Cập nhật đánh giá",
      `Người dùng ${req.user.id} đã cập nhật đánh giá ${feedback.id}: đánh giá=${evaluation}, ghi chú=${note}, điểm=${rating}`
    );

    res.json({ success: true, data: feedback });
  } catch (err) {
    console.error("Error updating feedback:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const deleteFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const feedback = await Feedbacks.findByPk(id);
    if (!feedback)
      return res
        .status(404)
        .json({ success: false, message: "Feedback not found" });

    if (
      (req.user.role === "mentor" && feedback.type === "mentor_to_student") ||
      (req.user.role === "student" && feedback.type === "student_to_mentor")
    ) {
      await feedback.destroy();

      await logAction(
        req,
        "Xóa đánh giá",
        `Người dùng ${req.user.id} đã xóa feedback ${feedback.id} (buổi cố vấn: ${feedback.appointmentId}, loại: ${feedback.type})`
      );
      return res.json({ success: true, message: "Feedback deleted" });
    } else {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this feedback",
      });
    }
  } catch (err) {
    console.error("Error deleting feedback:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getListFeedbacks,
  getListFeedback,
  addFeedback,
  updateFeedback,
  deleteFeedback,
  getFeedbacksByUser,
};
