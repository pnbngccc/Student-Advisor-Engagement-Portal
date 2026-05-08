const {
  Appointments,
  User,
  Students,
  Mentors,
  Connections,
  AppointmentParticipants,

  Schedules,
} = require("../model");
const { logAction } = require("../service/auditlog");
const { createNotification } = require("../service/notificationService");
const AppointmentService = require("../service/appointmentService");

const { Op } = require("sequelize");
const dayjs = require("dayjs");
const utc = require("dayjs/plugin/utc");
const timezone = require("dayjs/plugin/timezone");

dayjs.extend(utc);
dayjs.extend(timezone);

const getListAppointments = async (req, res) => {
  try {
    const appointments = await Appointments.findAll({
      include: [
        {
          model: Connections,
          as: "connection",
          include: [
            {
              model: Students,
              as: "student",

              include: [
                {
                  model: User,
                  as: "user",
                  attributes: ["fullname"],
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
                  attributes: ["fullname"],
                },
              ],
            },
          ],
        },
      ],
      order: [["appointment_time", "DESC"]],
      limit: 5,
    });

    const formatted = appointments.map((a) => ({
      id: a.id,
      time: a.appointment_time,
      status: a.status,
      type: a.type,
      studentName: a.connection?.student?.user?.fullname || "Không có",
      mentorName: a.connection?.mentor?.user?.fullname || "Không có",
    }));

    res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch appointment",
      error: error.message,
    });
  }
};

const getAppointmentsByStudent = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const userId = req.user.id;

    const student = await Students.findOne({ where: { userId } });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found for current user",
      });
    }

    const appointments = await Appointments.findAll({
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
              where: { id: student.id },
              required: true,
              include: [
                {
                  model: User,
                  as: "user",
                  attributes: ["fullname", "avatar", "email", "phone"],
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
                  attributes: ["fullname", "avatar", "email", "phone"],
                },
              ],
            },
          ],
        },
        {
          model: User,
          as: "creator",
          attributes: ["fullname", "avatar", "email", "phone"],
        },
        {
          model: AppointmentParticipants,
          as: "participants",
          required: false,
          include: [
            {
              model: Students,
              as: "student",
              where: { id: student.id },
              required: false,
              include: [
                {
                  model: User,
                  as: "user",
                  attributes: ["fullname", "avatar", "email", "phone"],
                },
              ],
            },
          ],
        },
      ],
      order: [["appointment_time", "DESC"]],
    });

    res.status(200).json({ success: true, data: appointments });
  } catch (err) {
    console.error("Lỗi khi lấy lịch hẹn theo sinh viên:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const getListAppointment = async (req, res) => {
  const appointmentId = req.params.id;

  try {
    const appointment = await Appointments.findOne({
      where: { id: appointmentId },
      include: [
        {
          model: Connections,
          as: "connection",
          include: [
            {
              model: Students,
              as: "student",
              include: [
                {
                  model: User,
                  as: "user",
                  attributes: ["fullname", "avatar", "email", "phone"],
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
                  attributes: ["fullname", "avatar", "email", "phone"],
                },
              ],
            },
          ],
        },
        {
          model: User,
          as: "creator",
          attributes: ["fullname", "avatar", "email", "phone"],
        },
        {
          model: AppointmentParticipants,
          as: "participants",
          include: [
            {
              model: Students,
              as: "student",
              include: [
                {
                  model: User,
                  as: "user",
                  attributes: ["fullname", "avatar", "email", "phone"],
                },
              ],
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
              include: [
                {
                  model: User,
                  as: "user",
                  attributes: ["fullname", "avatar", "email", "phone"],
                },
              ],
            },
          ],
        },
      ],
    });
    if (!appointment)
      return res
        .status(404)
        .json({ success: false, message: "Appointment not found" });
    res.json({ success: true, data: appointment });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const addAppointment = async (req, res) => {
  try {
    const {
      connectionId,
      appointment_time,
      note,
      topic,
      location,
      participants,
      scheduleId,
      method,
      summary,
      issueStudent,
      meetingLink,
    } = req.body;

    if (!appointment_time) {
      return res
        .status(400)
        .json({ success: false, message: "appointment_time is required" });
    }

    let newAppointment;

    if (req.user.role === "student") {
      newAppointment = await AppointmentService.createStudentAppointment({
        user: req.user,
        connectionId,
        appointment_time,
        note,
        topic,
        location,
        scheduleId,
        method,
        io: req.io,
      });
    } else if (req.user.role === "mentor") {
      newAppointment = await AppointmentService.createMentorSession({
        user: req.user,
        appointment_time,
        note,
        topic,
        location,
        participants,
        meetingLink,
        summary,
        issueStudent,
        io: req.io,
      });
    } else {
      return res.status(403).json({
        success: false,
        message: "Only student or mentor can create appointment",
      });
    }

    const formattedDate = dayjs(appointment_time)
      .tz("Asia/Ho_Chi_Minh")
      .format("HH:mm DD/MM/YYYY");

    // Kiểm tra nếu dayjs không parse được (trường hợp chuỗi quá lỗi)
    if (formattedDate === "Invalid Date") {
      console.error("Lỗi format ngày:", appointment_time);
    }

    const logMessage =
      req.user.role === "mentor"
        ? `Cố vấn ${req.user.fullname} đã tạo buổi cố vấn ${topic} (ID: ${newAppointment.id}) vào lúc ${formattedDate}`
        : `Sinh viên ${req.user.fullname} đã hẹn lịch buổi tư vấn ${topic} (ID: ${newAppointment.id}) vào lúc ${formattedDate}`;

    await logAction(req, "Thêm buổi hẹn", logMessage);

    return res.status(201).json({ success: true, data: newAppointment });
  } catch (error) {
    console.error("Error adding appointment:", error);

    return res.status(400).json({ success: false, message: error.message });
  }
};

const updateAppointment = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await AppointmentService.updateAppointment(
      id,
      req.user,
      req.body,
      req.io
    );
    if (!result || !result.data) {
      return res.status(400).json({
        success: false,
        message: result?.message || "Cập nhật không thành công",
      });
    }
    const appt = result.data;
    await logAction(
      req,
      "Cập nhật buổi hẹn",
      `Cố vấn ${req.user.fullname} đã cập nhật buổi hẹn ${appt.topic} (ID: ${appt.id}) — trạng thái: ${appt.status}`
    );

    return res.status(200).json(result);
  } catch (error) {
    console.error("Error updating appointment:", error);

    if (error.status) {
      return res
        .status(error.status)
        .json({ success: false, message: error.message });
    }

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};
const markMeetingJoined = async (req, res) => {
  try {
    const { id } = req.params;
    const appointment = await Appointments.findByPk(id);

    if (!appointment) {
      return res
        .status(404)
        .json({ success: false, message: "Appointment not found" });
    }
    if (req.user.role === "mentor") {
      appointment.mentorJoined = true;
    } else if (req.user.role === "student") {
      appointment.studentJoined = true;
    } else {
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });
    }

    if (appointment.mentorJoined && appointment.studentJoined) {
      appointment.status = "in_progress";
    }

    await appointment.save();
    const roleVN = req.user.role === "mentor" ? "Cố vấn" : "Sinh viên";

    await logAction(
      req,
      "Xác nhận tham gia buổi hẹn",
      `${roleVN} ${req.user.fullname} đã xác nhận tham gia buổi hẹn ${appointment.topic} (ID: ${appointment.id})`
    );
    res
      .status(200)
      .json({ success: true, message: "Marked as joined", data: appointment });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const rescheduleAppointment = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await AppointmentService.rescheduleAppointment(
      id,
      req.user,
      req.body,
      req.io
    );

    const { data: appointment, newTimeFormatted } = result;

    await logAction(
      req,
      "Dời lịch hẹn",
      `Cố vấn ${req.user.fullname} dời lịch ID:${appointment.id} sang ${newTimeFormatted}`
    );

    return res.status(200).json({
      success: true,
      message: result.message,
      data: appointment,
    });
  } catch (error) {
    console.error("Lỗi dời lịch:", error);
    if (error.status) {
      return res
        .status(error.status)
        .json({ success: false, message: error.message });
    }
    return res
      .status(500)
      .json({ success: false, message: "Lỗi hệ thống.", error: error.message });
  }
};
const getStudentBookingHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 6;
    const offset = (page - 1) * limit;

    const student = await Students.findOne({ where: { userId } });
    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student not found" });
    }

    const historyStatuses = ["completed", "cancelled", "rejected", "missed"];

    const { count, rows } = await Appointments.findAndCountAll({
      where: {
        type: "student_request",
        status: { [Op.in]: historyStatuses },
      },
      distinct: true,
      limit: limit,
      offset: offset,
      include: [
        {
          model: Connections,
          as: "connection",
          required: true,
          include: [
            {
              model: Students,
              as: "student",
              where: { id: student.id },
              required: true,
              include: [
                {
                  model: User,
                  as: "user",
                  attributes: ["fullname", "avatar", "email", "phone"],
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
                  attributes: ["fullname", "avatar", "email", "phone"],
                },
              ],
            },
          ],
        },

        {
          model: User,
          as: "creator",
          attributes: ["fullname", "avatar", "email", "phone"],
        },
      ],
      order: [["appointment_time", "DESC"]],
    });

    return res.json({
      success: true,
      data: rows,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: page,
        itemsPerPage: limit,
      },
    });
  } catch (err) {
    console.error("Lỗi lấy lịch sử sinh viên:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

const getDashboardStatistics = async (req, res) => {
  try {
    const data = await AppointmentService.getDashboardStatistics();

    res.status(200).json({
      success: true,
      data: data,
    });
  } catch (error) {
    console.error("Lỗi thống kê dashboard:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
module.exports = {
  getListAppointments,
  getListAppointment,
  addAppointment,
  updateAppointment,
  getAppointmentsByStudent,
  markMeetingJoined,
  rescheduleAppointment,
  getStudentBookingHistory,
  getDashboardStatistics,
};
