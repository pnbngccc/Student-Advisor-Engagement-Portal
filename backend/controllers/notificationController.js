const {
  Notifications,
  User,
  AppointmentParticipants,
  Appointments,
  Students,
} = require("../model");

// Lấy tất cả thông báo
const getListNotifications = async (req, res) => {
  try {
    const notifications = await Notifications.findAll({
      include: [
        { model: User, as: "user", attributes: ["id", "username", "email"] },
      ],
      order: [["createdAt", "DESC"]],
    });
    return res.json({ success: true, data: notifications });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ error: "Lỗi server khi lấy danh sách thông báo" });
  }
};

// Lấy thông báo của 1 user và đánh dấu đã đọc
const getListNotification = async (req, res) => {
  try {
    const { id } = req.params;

    const student = await Students.findOne({ where: { userId: id } });

    const whereParticipants = {};
    if (student) {
      whereParticipants.studentId = student.id;
    }

    const notifications = await Notifications.findAll({
      where: { userId: id },
      include: [
        {
          model: Appointments,
          as: "appointment",
          include: [
            {
              model: AppointmentParticipants,
              as: "participants",
              where: whereParticipants,
              required: false,
            },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    return res.json({ success: true, data: notifications });
  } catch (error) {
    console.error("Error getListNotification:", error);
    return res.status(500).json({ error: "Lỗi server khi lấy thông báo" });
  }
};

//Đánh dấu đã đọc
const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    await Notifications.update({ is_read: true }, { where: { id } });
    return res.json({ success: true });
  } catch (error) {
    console.error("Error markAsRead:", error);
    return res.status(500).json({ error: "Lỗi khi cập nhật thông báo" });
  }
};

module.exports = {
  getListNotifications,
  getListNotification,
  markAsRead,
};
