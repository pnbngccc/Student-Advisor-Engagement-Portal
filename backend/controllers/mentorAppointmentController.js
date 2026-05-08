const {
  Appointments,
  Mentors,
  Connections,
  Students,
  User,
  Feedbacks,
  AppointmentParticipants,
  Schedules,
} = require("../model");
//dành cho admin
const { Op, fn, col, literal, Sequelize } = require("sequelize");
const getAppointmentsForMentor = async (req, res) => {
  try {
    if (req.user.role !== "mentor")
      return res
        .status(403)
        .json({ success: false, message: "Only mentor can view this" });

    const mentor = await Mentors.findOne({ where: { userId: req.user.id } });
    if (!mentor)
      return res
        .status(404)
        .json({ success: false, message: "Mentor not found" });

    const appointments = await Appointments.findAll({
      where: { type: "student_request" },
      include: [
        {
          model: Connections,
          as: "connection",
          where: { mentorId: mentor.id },
          include: [
            {
              model: Students,
              as: "student",
              include: [{ model: User, as: "user" }],
            },
          ],
        },
        {
          model: Schedules,
          as: "schedule",
          attributes: ["start_time", "end_time", "date"],
        },
      ],
    });

    res.json({ success: true, data: appointments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Tổng số lần đặt lịch với 1 mentor

const getAppointmentsSessionForMentor = async (req, res) => {
  try {
    const { role, id: userId } = req.user;

    
    let whereCondition = { type: "mentor_session" };
    if (role === "mentor") {
      whereCondition.userId = userId;
    }

    const appointments = await Appointments.findAll({
      where: whereCondition,
      include: [
        
        {
          model: User,
          as: "creator",
          attributes: ["fullname", "email", "avatar", "phone"],
        },

      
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
                  attributes: ["fullname", "email", "avatar", "phone"],
                },
              ],
            },
          ],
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
                  attributes: ["fullname", "email", "avatar", "phone"],
                },
              ],
            },
          ],
        },

        {
          model: Feedbacks,
          as: "feedbacks",
          include: [
            {
              model: AppointmentParticipants,
              as: "participant",
              include: [
                {
                  model: Students,
                  as: "student",
                  attributes: ["id"],
                  include: [
                    {
                      model: User,
                      as: "user",
                      attributes: ["fullname", "email", "phone"],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
      order: [["appointment_time", "DESC"]],
    });

    if (role === "mentor" && appointments.length === 0) {
      const mentor = await Mentors.findOne({ where: { userId } });
      if (!mentor) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy mentor trong hệ thống",
        });
      }
    }

    return res.json({ success: true, data: appointments });
  } catch (err) {
    console.error("Lỗi khi lấy danh sách buổi cố vấn:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

const getTotalAppointmentsForMentor = async (req, res) => {
  try {
    if (req.user.role !== "mentor") {
      return res.status(403).json({
        success: false,
        message: "Only mentors can view their appointments",
      });
    }

    const mentor = await Mentors.findOne({ where: { userId: req.user.id } });
    if (!mentor) {
      return res
        .status(404)
        .json({ success: false, message: "Mentor not found" });
    }

    const totalAppointments = await Appointments.count({
      where: { type: "student_request" },
      include: [
        {
          model: Connections,
          as: "connection",
          where: { mentorId: mentor.id },
        },
      ],
    });

    return res.json({
      success: true,
      mentorId: mentor.id,
      totalAppointments,
    });
  } catch (err) {
    console.error("Error counting appointments for mentor:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

const countMentorSessions = async (req, res) => {
  try {
    const total = await Appointments.count({
      where: { type: "mentor_session" },
    });
    return res.status(200).json({ success: true, total });
  } catch (error) {
    console.error("Error counting mentor sessions:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
// Thống kê theo tuần
const getWeeklyMentorSessions = async (req, res) => {
  const { id: userId } = req.user;
  try {
    const mentor = await Mentors.findOne({ where: { userId: req.user.id } });
    if (!mentor)
      return res
        .status(404)
        .json({ success: false, message: "Mentor not found" });

    const sessions = await Appointments.findAll({
      where: {
        userId: userId,
        type: "mentor_session",
      },
      attributes: [
        
        [
          Sequelize.literal(
            "DATE_SUB(appointment_time, INTERVAL (DAYOFWEEK(appointment_time) + 5) % 7 DAY)"
          ),
          "weekStart",
        ],
        [fn("COUNT", "*"), "totalSessions"],
      ],
      group: ["weekStart"],
      order: [["weekStart", "ASC"]],
      raw: true,
    });

   
    const result = sessions.map((s) => {
      const start = new Date(s.weekStart);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      const label = `${start.getDate()}/${
        start.getMonth() + 1
      } - ${end.getDate()}/${end.getMonth() + 1}`;
      return { week: label, totalSessions: s.totalSessions };
    });

    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Thống kê theo tháng
const getMonthlyMentorSessions = async (req, res) => {
  const { id: userId } = req.user;

  try {
    const mentor = await Mentors.findOne({ where: { userId: req.user.id } });
    if (!mentor)
      return res
        .status(404)
        .json({ success: false, message: "Mentor not found" });

    const sessions = await Appointments.findAll({
      where: {
        userId: userId, 
        type: "mentor_session", 
      },
      
      attributes: [
        [fn("MONTH", col("appointment_time")), "month"],
        [fn("COUNT", "*"), "totalSessions"],
      ],
      group: ["month"],
      order: [["month", "ASC"]],
      raw: true,
    });

    res.json({ success: true, data: sessions });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getMentorWorkTime = async (req, res) => {
  try {
    const { id: userId } = req.user;

   
    const mentor = await Mentors.findOne({ where: { userId } });
    if (!mentor)
      return res
        .status(404)
        .json({ success: false, message: "Mentor not found" });

   
    const calculateTotalHours = (appointments) => {
      let total = 0;
     
      const DEFAULT_DURATION_HOURS = 1.5;

      appointments.forEach((appt) => {
        if (appt.schedule) {
          
          const start = new Date(appt.schedule.start_time);
          const end = new Date(appt.schedule.end_time);

          const durationMs = end - start;
          const durationHours = durationMs / (1000 * 60 * 60);

          if (durationHours > 0) {
            total += durationHours;
          }
        }
        
        else {
        
          total += DEFAULT_DURATION_HOURS;
        }
      });

      return total;
    };

   
    const mySessions = await Appointments.findAll({
      where: {
        status: "completed",
        type: "mentor_session",
        userId: userId,
      },
      include: [
        {
          model: Schedules,
          as: "schedule",
          required: false, 
        },
      ],
    });

   
    const studentRequests = await Appointments.findAll({
      where: {
        status: "completed",
        type: "student_request",
      },
      include: [
        {
          model: Connections,
          as: "connection",
          where: { mentorId: mentor.id },
          required: true,
        },
        {
          model: Schedules,
          as: "schedule",
          required: false,
        },
      ],
    });

    const hoursFromMySessions = calculateTotalHours(mySessions);
    const hoursFromRequests = calculateTotalHours(studentRequests);

    const finalTotalHours = hoursFromMySessions + hoursFromRequests;
    const roundedHours = Math.round(finalTotalHours * 100) / 100;

    return res.json({
      success: true,
      hours: roundedHours,
      count: mySessions.length + studentRequests.length,
    });
  } catch (err) {
    console.error("Error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

const getMentorSessionHistory = async (req, res) => {
  try {
    const { role, id: userId } = req.user;

    
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 6; 
    const offset = (page - 1) * limit;

   
    if (role !== "mentor") {
      return res.status(403).json({ success: false, message: "Access denied" });
    }


    const historyStatuses = ["completed", "cancelled", "missed", "rejected"];

    
    const { count, rows } = await Appointments.findAndCountAll({
      where: {
        userId: userId, 
        type: "mentor_session",
        status: { [Op.in]: historyStatuses }, 
      },
      limit: limit, 
      offset: offset, 
      distinct: true, 
      include: [
        {
          model: User,
          as: "creator",
          attributes: ["fullname", "email", "avatar", "phone"],
        },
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
                  attributes: ["fullname", "email", "avatar", "phone"],
                },
              ],
            },
          ],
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
                  attributes: ["fullname", "email", "avatar", "phone"],
                },
              ],
            },
          ],
        },
        {
          model: Feedbacks,
          as: "feedbacks",
          include: [
            {
              model: AppointmentParticipants,
              as: "participant",
              include: [
                {
                  model: Students,
                  as: "student",
                  attributes: ["id"],
                  include: [
                    {
                      model: User,
                      as: "user",
                      attributes: ["fullname", "email", "phone"],
                    },
                  ],
                },
              ],
            },
          ],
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
    console.error("Lỗi khi lấy lịch sử buổi cố vấn:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

const getAllMentorsWorkTimeReport = async (req, res) => {
  try {
   
    if (req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const mentors = await Mentors.findAll({
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "fullname", "email"],
        },
      ],
    });

    const appointments = await Appointments.findAll({
      where: { status: "completed" },
      include: [
        {
          model: Schedules,
          as: "schedule",
          required: false, 
        },
        {
          model: Connections,
          as: "connection", 
        },
      ],
    });

    const calculateDuration = (appt) => {
      
      if (appt.schedule && appt.schedule.start_time && appt.schedule.end_time) {
        const start = new Date(appt.schedule.start_time);
        const end = new Date(appt.schedule.end_time);
        const hours = (end - start) / (1000 * 60 * 60);
        return hours > 0 ? hours : 0;
      }
    
      if (appt.type === "mentor_session") {
        return 1.5;
      }
      return 0; 
    };

    const mentorHoursMap = {};

    appointments.forEach((appt) => {
      let mentorId = null;

      if (appt.type === "mentor_session") {
        const mentor = mentors.find((m) => m.userId === appt.userId);
        if (mentor) mentorId = mentor.id;
      } else if (appt.type === "student_request") {
        
        if (appt.connection) {
          mentorId = appt.connection.mentorId;
        }
      }

      if (mentorId) {
        const duration = calculateDuration(appt);
        mentorHoursMap[mentorId] = (mentorHoursMap[mentorId] || 0) + duration;
      }
    });

    const result = mentors.map((m) => {
      const totalHours = mentorHoursMap[m.id] || 0;
      return {
        mentorId: m.id,
        fullname: m.user ? m.user.fullname : "Unknown",
        totalHours: Math.round(totalHours * 100) / 100, 
      };
    });

   
    result.sort((a, b) => b.totalHours - a.totalHours);

    return res.json({ success: true, data: result });
  } catch (err) {
    console.error("Error getting admin work time report:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getAppointmentsForMentor,
  getAppointmentsSessionForMentor,
  getTotalAppointmentsForMentor,
  countMentorSessions,
  getWeeklyMentorSessions,
  getMonthlyMentorSessions,
  getMentorWorkTime,
  getMentorSessionHistory,
  getAllMentorsWorkTimeReport,
};
