const { User, Messages, Connections, Mentors, Students } = require("../model");
const { Op } = require("sequelize");
const { createNotification } = require("../service/notificationService");

// Lấy danh sách chat (inbox)
const getInbox = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;
    const inboxMap = {};

    let connections = [];
    if (role === "mentor") {
      const mentor = await Mentors.findOne({ where: { userId } });
      if (mentor) {
        connections = await Connections.findAll({
          where: { mentorId: mentor.id, status: "accepted" },
          include: [
            {
              model: Students,
              as: "student",
              include: [
                {
                  model: User,
                  as: "user",
                  attributes: ["id", "fullname", "avatar"],
                },
              ],
            },
          ],
        });
      }
    } else {
      const student = await Students.findOne({ where: { userId } });
      if (student) {
        connections = await Connections.findAll({
          where: { studentId: student.id, status: "accepted" },
          include: [
            {
              model: Mentors,
              as: "mentor",
              include: [
                {
                  model: User,
                  as: "user",
                  attributes: ["id", "fullname", "avatar"],
                },
              ],
            },
          ],
        });
      }
    }

    for (const conn of connections) {
      let otherUser = role === "mentor" ? conn.student.user : conn.mentor.user;
      if (!otherUser) continue;

      inboxMap[otherUser.id] = {
        user: otherUser,
        content: "",
        lastTime: conn.updatedAt,
        unreadCount: 0,
        connectionId: conn.id,
        senderId: null,
      };
    }

    const messages = await Messages.findAll({
      where: { [Op.or]: [{ senderId: userId }, { receiverId: userId }] },
      order: [["createdAt", "DESC"]],
    });

    for (const msg of messages) {
      const otherId = msg.senderId === userId ? msg.receiverId : msg.senderId;

      if (!inboxMap[otherId]) continue;

      if (
        !inboxMap[otherId].lastTime ||
        new Date(msg.createdAt) > new Date(inboxMap[otherId].lastTime)
      ) {
        inboxMap[otherId].content = msg.content;
        inboxMap[otherId].lastTime = msg.createdAt;
        inboxMap[otherId].senderId = msg.senderId;
      }

      if (msg.receiverId === userId && !msg.is_read) {
        inboxMap[otherId].unreadCount += 1;
      }
    }

    const inbox = Object.values(inboxMap).sort(
      (a, b) => new Date(b.lastTime) - new Date(a.lastTime)
    );

    res.json({ success: true, data: inbox });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Gửi tin nhắn
const sendMessage = async (req, res) => {
  try {
    const { receiverId, content } = req.body;
    const senderId = req.user.id;

    if (!receiverId || !content)
      return res
        .status(400)
        .json({ success: false, message: "Thiếu thông tin" });

    const senderMentor = await Mentors.findOne({ where: { userId: senderId } });
    const senderStudent = await Students.findOne({
      where: { userId: senderId },
    });
    const receiverMentor = await Mentors.findOne({
      where: { userId: receiverId },
    });
    const receiverStudent = await Students.findOne({
      where: { userId: receiverId },
    });

    let connection = null;
    if (senderMentor && receiverStudent) {
      connection = await Connections.findOne({
        where: { mentorId: senderMentor.id, studentId: receiverStudent.id },
      });
    } else if (senderStudent && receiverMentor) {
      connection = await Connections.findOne({
        where: { mentorId: receiverMentor.id, studentId: senderStudent.id },
      });
    }

    if (!connection || connection.status !== "accepted")
      return res.status(400).json({
        success: false,
        message: "Không thể gửi tin nhắn: chưa có kết nối hoặc chưa accepted",
      });

    const newMsg = await Messages.create({
      senderId,
      receiverId,
      content,
      connectionId: connection.id,
      is_read: false,
    });

    await createNotification(
      receiverId,
      "Bạn có 1 tin nhắn mới",
      "chat",
      null,
      req.io
    );

    res.status(201).json({ success: true, data: newMsg });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Lấy hội thoại
const getConversation = async (req, res) => {
  try {
    const userId = req.user.id;
    const otherId = req.params.id;

    const messages = await Messages.findAll({
      where: {
        [Op.or]: [
          { senderId: userId, receiverId: otherId },
          { senderId: otherId, receiverId: userId },
        ],
      },
      include: [
        { model: User, as: "sender", attributes: ["id", "fullname", "avatar"] },
        {
          model: User,
          as: "receiver",
          attributes: ["id", "fullname", "avatar"],
        },
      ],
      order: [["createdAt", "ASC"]],
    });

    await Messages.update(
      { is_read: true },
      {
        where: { receiverId: userId, senderId: otherId, is_read: false },
      }
    );

    res.json({ success: true, data: messages });
  } catch (err) {
    console.error("Error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getInbox, sendMessage, getConversation };
