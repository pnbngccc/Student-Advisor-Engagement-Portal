const { Connections, User, Students, Mentors } = require("../model");
const { createNotification } = require("../service/notificationService");
const { logAction } = require("../service/auditlog");

// Lấy danh sách kết nối của user (mentor hoặc student)
const getMyConnections = async (req, res) => {
  try {
    let whereClause = {};

    if (req.user.role === "student") {
      const student = await Students.findOne({
        where: { userId: req.user.id },
      });
      if (!student) {
        return res
          .status(404)
          .json({ success: false, message: "Student not found" });
      }

      if (student.mainMentorId) {
        const existingConnection = await Connections.findOne({
          where: {
            studentId: student.id,
            mentorId: student.mainMentorId,
          },
        });

        if (!existingConnection) {
          await Connections.create({
            studentId: student.id,
            mentorId: student.mainMentorId,
            status: "accepted",
          });
        }
      }

      whereClause.studentId = student.id;
    } else if (req.user.role === "mentor") {
      const mentor = await Mentors.findOne({ where: { userId: req.user.id } });
      if (!mentor) {
        return res
          .status(404)
          .json({ success: false, message: "Mentor not found" });
      }
      whereClause.mentorId = mentor.id;
    } else {
      return res.status(403).json({ success: false, message: "Invalid role" });
    }

    const connections = await Connections.findAll({
      where: whereClause,
      include: [
        {
          model: Mentors,
          as: "mentor",
          include: [
            {
              model: User,
              as: "user",
              attributes: ["fullname", "avatar", "email", "phone", "role"],
            },
          ],
        },
        {
          model: Students,
          as: "student",
          include: [
            {
              model: User,
              as: "user",
              attributes: ["fullname", "avatar", "email", "phone", "role"],
            },
          ],
        },
      ],
    });

    for (const conn of connections) {
      const student = await Students.findByPk(conn.studentId);
      conn.dataValues.isSystemAssigned =
        student?.mainMentorId === conn.mentorId;
    }

    res.json({ success: true, data: connections });
  } catch (err) {
    console.error("Error fetching connections:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// Gửi yêu cầu kết nối (student → mentor)
const requestConnection = async (req, res) => {
  try {
    const { mentorId } = req.body;

    if (req.user.role !== "student") {
      return res
        .status(403)
        .json({ success: false, message: "Only students can send requests" });
    }

    const student = await Students.findOne({
      where: { userId: req.user.id },
      include: [{ model: User, as: "user", attributes: ["fullname"] }],
    });
    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student not found" });
    }

    const mentor = await Mentors.findByPk(mentorId);
    if (!mentor) {
      return res
        .status(404)
        .json({ success: false, message: "Mentor not found" });
    }

    const existing = await Connections.findOne({
      where: { studentId: student.id, mentorId: mentor.id },
    });

    if (existing) {
      if (existing.status === "pending") {
        return res.json({
          success: false,
          message: "Request already sent, waiting for mentor",
        });
      }
      if (existing.status === "accepted") {
        return res.json({
          success: false,
          message: "You are already connected",
        });
      }
      if (existing.status === "rejected") {
        return res.json({
          success: false,
          message:
            "Kết nối của bạn đã bị từ chối, không thể kết nối lại được nữa!",
        });
      }

      if (existing.status === "cancelled") {
        await existing.update({ status: "pending" });
        await createNotification(
          mentor.userId,
          `Bạn có yêu cầu kết nối mới từ sinh viên ${student.user.fullname}`,
          "connection",
          null,
          req.io
        );

        return res.json({
          success: true,
          message: "Request re-sent successfully",
          data: existing,
        });
      }
    }

    const connection = await Connections.create({
      studentId: student.id,
      mentorId: mentor.id,
      status: "pending",
    });

    await logAction(
      req,
      "Gửi yêu cầu kết nối",
      `Sinh viên ${student.user.fullname} đã gửi yêu cầu kết nối đến cố vấn (mentorId: ${mentor.id}).`
    );
    await createNotification(
      mentor.userId,
      `Bạn có yêu cầu kết nối mới từ sinh viên ${student.user.fullname}`,
      "connection",
      null,
      req.io
    );

    return res.status(201).json({
      success: true,
      data: connection,
      message: "Request sent",
    });
  } catch (err) {
    console.error("Error creating connection:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Mentor -> sv
const respondConnection = async (req, res) => {
  try {
    const { action } = req.body;
    const connectionId = req.params.id;

    const connection = await Connections.findByPk(connectionId);
    if (!connection) {
      return res
        .status(404)
        .json({ success: false, message: "Connection not found" });
    }

    if (req.user.role !== "mentor") {
      return res
        .status(403)
        .json({ success: false, message: "Only mentor can respond" });
    }

    const mentor = await Mentors.findOne({
      where: { userId: req.user.id },
      include: [{ model: User, as: "user", attributes: ["fullname"] }],
    });

    if (!mentor || connection.mentorId !== mentor.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized for this connection",
      });
    }

    let msg = "";
    if (action === "accept") {
      connection.status = "accepted";
      msg = `Yêu cầu kết nối của bạn đã được cố vấn ${mentor.user.fullname} chấp nhận.`;
    } else if (action === "reject") {
      connection.status = "rejected";
      msg = `Yêu cầu kết nối của bạn đã bị cố vấn ${mentor.user.fullname} từ chối.`;
    } else if (action === "cancel") {
      connection.status = "cancelled";
      msg = `Cố vấn ${mentor.user.fullname} đã hủy kết nối với bạn.`;
    } else {
      return res
        .status(400)
        .json({ success: false, message: "Invalid action" });
    }

    await connection.save();

    await logAction(
      req,
      `Phản hồi yêu cầu kết nối (${action})`,
      `Cố vấn ${mentor.user.fullname} đã ${
        action === "accept"
          ? "chấp nhận"
          : action === "reject"
          ? "từ chối"
          : "hủy"
      } yêu cầu kết nối với sinh viên (studentId: ${connection.studentId}).`
    );

    const student = await Students.findByPk(connection.studentId);
    if (student) {
      await createNotification(student.userId, msg, "connection", null, req.io);
    }
    res.json({ success: true, data: connection });
  } catch (err) {
    console.error("Error responding connection:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// Mentor xem tổng số kết nối của chính mình
const getMyConnectionCount = async (req, res) => {
  try {
    if (req.user.role !== "mentor") {
      return res.status(403).json({
        success: false,
        message: "Only mentors can view their connection count",
      });
    }

    const mentor = await Mentors.findOne({ where: { userId: req.user.id } });
    if (!mentor) {
      return res
        .status(404)
        .json({ success: false, message: "Mentor not found" });
    }

    const totalConnections = await Connections.count({
      where: { mentorId: mentor.id },
    });

    return res.json({
      success: true,
      mentorId: mentor.id,
      totalConnections,
    });
  } catch (err) {
    console.error("Error counting mentor connections:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Student hủy kết nối với mentor
const cancelConnection = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can cancel a connection",
      });
    }

    const connectionId = req.params.id;

    const student = await Students.findOne({
      where: { userId: req.user.id },
      include: [{ model: User, as: "user", attributes: ["fullname"] }],
    });
    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student not found" });
    }

    const connection = await Connections.findByPk(connectionId);
    if (!connection || connection.studentId !== student.id) {
      return res
        .status(404)
        .json({ success: false, message: "Connection not found or not yours" });
    }

    if (connection.status === "pending" || connection.status === "accepted") {
      connection.status = "cancelled";
      await connection.save();

      await logAction(
        req,
        "Hủy kết nối",
        `Sinh viên ${student.user.fullname} đã hủy kết nối với cố vấn (mentorId: ${connection.mentorId}).`
      );

      const mentor = await Mentors.findByPk(connection.mentorId);
      if (mentor) {
        await createNotification(
          mentor.userId,
          `Sinh viên ${student.user.fullname} đã hủy kết nối với bạn.`,
          "connection",
          null,
          req.io
        );
      }

      return res.json({
        success: true,
        message: "Connection cancelled",
        data: connection,
      });
    } else {
      return res
        .status(400)
        .json({ success: false, message: "Cannot cancel this connection" });
    }
  } catch (err) {
    console.error("Error cancelling connection:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getMyConnections,
  requestConnection,
  respondConnection,
  getMyConnectionCount,
  cancelConnection,
};
