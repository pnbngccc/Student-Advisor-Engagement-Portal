const { SubTopics, Topics, User, Posts } = require("../model");
const { Op } = require("sequelize");
const { createNotification } = require("../service/notificationService");
const { logAction } = require("../service/auditlog");

// Lấy danh sách tất cả SubTopics
const getListSubTopics = async (req, res) => {
  try {
    const user = req.user;
    let whereCondition = {};

    if (!user || user.role === "mentor" || user.role === "student") {
      whereCondition = { isActive: true, isDeleted: false };
    } else if (user.role === "admin") {
      whereCondition = {};
    } else {
      whereCondition = { isActive: true, isDeleted: false };
    }

    const subTopics = await SubTopics.findAll({
      where: whereCondition,
      include: [
        { model: Topics, attributes: ["id", "title"], as: "topic" },
        { model: User, as: "creator", attributes: ["id", "fullname", "role"] },
      ],

      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({
      success: true,
      data: subTopics,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error fetching subtopics",
      error: error.message,
    });
  }
};

// Lấy danh sách SubTopics theo Topic
const getListSubTopic = async (req, res) => {
  const topicId = req.params.id;
  const user = req.user;
  try {
    if (!topicId) {
      return res.status(400).json({
        success: false,
        message: "Missing topic ID",
      });
    }

    let whereCondition = { topicId };

    if (!user) {
      whereCondition = { topicId, status: "approved", isActive: true };
    } else if (user.role === "mentor") {
      whereCondition = {
        topicId,
        isActive: true,
        [Op.or]: [
          { status: "approved", isActive: true },
          { createdBy: user.id },
        ],
      };
    } else if (user.role !== "admin") {
      whereCondition = { topicId, status: "approved", isActive: true };
    }
    const subTopics = await SubTopics.findAll({
      where: whereCondition,
      include: [
        { model: User, as: "creator", attributes: ["id", "fullname", "role"] },
      ],
    });

    return res.status(200).json({
      success: true,
      data: subTopics,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error fetching subtopics by topic.",
      error: error.message,
    });
  }
};

// Thêm SubTopic (Admin hoặc CVHT)

const addSubTopic = async (req, res) => {
  const { title, topicId } = req.body;

  if (req.user.role !== "admin" && req.user.role !== "mentor") {
    return res.status(403).json({
      message: "Access denied. Only admin or mentor can create subtopics.",
    });
  }

  try {
    const topic = await Topics.findByPk(topicId);
    if (!topic) {
      return res.status(404).json({ message: "Topic not found." });
    }

    const newSubTopic = await SubTopics.create({
      title,
      topicId,
      createdBy: req.user.id,
      isActive: true,
      status: req.user.role === "admin" ? "approved" : "pending",
      isDeleted: false,
    });

    await logAction(
      req,
      "Thêm tiểu mục",
      `${req.user.role} ${req.user.fullname} đã tạo tiểu mục ${title} trong chủ đề ${topic.title}.`
    );
    if (req.user.role === "mentor") {
      const admins = await User.findAll({ where: { role: "admin" } });

      for (const admin of admins) {
        await createNotification(
          admin.id,
          `Cố vấn ${req.user.fullname} đã tạo tiểu mục "${title}" cần duyệt.`,
          "approval",
          null,
          req.io
        );
      }
    }
    res.status(201).json({ success: true, data: newSubTopic });
  } catch (error) {
    console.error("Error creating subtopic:", error);
    res.status(500).json({ message: "Error creating subtopic", error });
  }
};

// Cập nhật SubTopic (Admin hoặc CVHT)

const updateSubTopic = async (req, res) => {
  const subTopicId = req.params.id;
  const { title } = req.body;

  if (req.user.role !== "admin" && req.user.role !== "mentor") {
    return res.status(403).json({
      message: "Access denied. Only admin or mentor can update subtopics.",
    });
  }

  try {
    const subTopic = await SubTopics.findByPk(subTopicId);
    if (!subTopic) {
      return res.status(404).json({ message: "SubTopic not found." });
    }

    await subTopic.update({ title });

    await logAction(
      req,
      "Cập nhật tiểu mục",
      `${req.user.role} ${req.user.fullname} đã cập nhật tiểu mục (ID: ${subTopic.id}) thành ${title}.`
    );
    res.status(200).json({ success: true, data: subTopic });
  } catch (error) {
    console.error("Error updating subtopic:", error);
    res.status(500).json({
      success: false,
      message: "Error updating subtopic.",
      error: error.message,
    });
  }
};


const toggleSubTopic = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    const subTopicId = req.params.id;
    const { reasonHide } = req.body || {};

    const subTopic = await SubTopics.findByPk(subTopicId, {
      include: [
        { model: User, as: "creator", attributes: ["id", "fullname", "role"] },
      ],
    });

    if (!subTopic) {
      return res
        .status(404)
        .json({ success: false, message: "SubTopic not found." });
    }

    const newStatus = !subTopic.isActive;

    if (!newStatus && (!reasonHide || reasonHide.trim() === "")) {
      return res.status(400).json({
        success: false,
        message: "Please provide a reason when hiding a SubTopic.",
      });
    }

    await subTopic.update({
      isActive: newStatus,
      reasonHide: newStatus ? null : reasonHide,
    });

    const notifyMessage = newStatus
      ? `Tiểu mục  "${subTopic.title}" của bạn đã được hiển thị lại.`
      : `Tiểu mục  "${subTopic.title}" của bạn đã bị ẩn. Lý do: ${
          reasonHide || "Không có lý do cụ thể."
        }`;

    await createNotification(
      subTopic.createdBy,
      notifyMessage,
      "moderation",
      null,
      req.io
    );

    await logAction(
      req,
      newStatus ? "Hiện lại tiểu mục" : "Ẩn tiêu mục",
      `Tiểu mục ${subTopic.title} (ID: ${subTopic.id}) đã ${
        newStatus ? "hiển thị" : "ẩn"
      }${!newStatus ? ` | Lý do: ${reasonHide || "Không có"}` : ""}`
    );
    res.status(200).json({
      success: true,
      message: `SubTopic ${newStatus ? "restored" : "hidden"} successfully.`,
      subTopic,
    });
  } catch (error) {
    console.error("Error updating SubTopic status:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update SubTopic status.",
      error: error.message,
    });
  }
};

//phục hồi

const restoreSubTopic = async (req, res) => {
  const subTopicId = req.params.id;

  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Chỉ admin mới có thể khôi phục tiểu mục.",
      });
    }

    const subTopic = await SubTopics.findOne({ where: { id: subTopicId } });
    if (!subTopic) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy tiểu mục." });
    }

    if (!subTopic.isDeleted) {
      return res.status(400).json({
        success: false,
        message: "Tiểu mục này chưa bị xóa, không cần khôi phục.",
      });
    }

    await subTopic.update({ isDeleted: false, isActive: true });

    const notifyMessage = `Tiểu mục "${subTopic.title}" của bạn đã được khôi phục bởi quản trị viên.`;
    await createNotification(
      subTopic.createdBy,
      notifyMessage,
      "moderation",
      null,
      req.io
    );

    await logAction(
      req,
      "Khôi phục tiểu mục",
      `Tiểu mục ${subTopic.title} (ID: ${subTopic.id}) đã được khôi phục bởi admin.`
    );
    res.status(200).json({
      success: true,
      message: "Khôi phục tiểu mục thành công.",
      data: subTopic,
    });
  } catch (error) {
    console.error("Lỗi khi khôi phục tiểu mục:", error);
    res.status(500).json({
      success: false,
      message: "Không thể khôi phục tiểu mục.",
      error: error.message,
    });
  }
};

//  Đếm tổng số bài viết (Posts) thuộc một SubTopic

const countPostsBySubTopic = async (req, res) => {
  try {
    const subTopicId = req.params.id;

    const total = await Posts.count({ where: { subTopicId } });

    res.status(200).json({
      success: true,
      subTopicId,
      total_posts: total,
    });
  } catch (error) {
    console.error("Lỗi khi đếm số lượng bài viết:", error);
    res.status(500).json({
      success: false,
      message: "Không thể đếm số lượng bài viết.",
      error: error.message,
    });
  }
};

const deleteSubTopic = async (req, res) => {
  const subTopicId = req.params.id;
  try {
    if (req.user.role !== "admin") {
      return res
        .status(403)
        .json({ success: false, message: "Access denied. Admin only." });
    }

    const subTopic = await SubTopics.findOne({
      where: { id: subTopicId, isDeleted: false },
    });
    if (!subTopic) {
      return res.status(404).json({
        success: false,
        message: "SubTopics not found or already deleted",
      });
    }

    await subTopic.update({ isDeleted: true, isActive: false });

    await logAction(
      req,
      "Xóa tiểu mục",
      `Tiểu mục ${subTopic.title} (ID: ${subTopic.id}) đã bị đánh dấu xoá`
    );
    res.status(200).json({
      success: true,
      message: "SubTopics soft-deleted successfully",
      subTopic,
    });
  } catch (error) {
    console.error("Error deleting topic:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const changeSubTopicStatus = async (req, res) => {
  const subTopicId = req.params.id;
  const user = req.user;

  if (user.role !== "admin") {
    return res
      .status(403)
      .json({ message: "You do not have permission to change status" });
  }

  try {
    const subTopic = await SubTopics.findByPk(subTopicId);
    if (!subTopic)
      return res.status(404).json({ message: "SubTopic not found" });

    const newStatus = subTopic.status === "pending" ? "approved" : "pending";
    await subTopic.update({ status: newStatus });

    await logAction(
      req,
      "Thay đổi trạng thái tiểu mục",
      `Tiểu mục ${subTopic.title} (ID: ${subTopic.id}) đã được đổi trạng thái sang ${newStatus}`
    );
    const message =
      newStatus === "approved"
        ? `Tiểu mục ${subTopic.title} của bạn đã được duyệt.`
        : `Tiểu mục ${subTopic.title} của bạn đã bị chuyển lại trạng thái chờ duyệt.`;

    await createNotification(
      subTopic.createdBy,
      message,
      "moderation",
      null,
      req.io
    );

    res.status(200).json({
      success: true,
      message: "Đổi trạng thái tiểu mục thành công.",
      data: subTopic,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Không thể đổi trạng thái tiểu mục.",
      error: error.message,
    });
  }
};

const getPendingSubTopicsByUser = async (req, res) => {
  try {
    const userId = req.user.id;
    const pendingSubTopics = await SubTopics.findAll({
      where: { createdBy: userId, status: "pending" },
      include: [
        { model: User, as: "creator", attributes: ["id", "fullname"] },
        { model: Topics, as: "topic", attributes: ["id", "title"] },
      ],
    });

    res.status(200).json({
      success: true,
      message: "Lấy danh sách tiểu mục chờ duyệt thành công.",
      data: pendingSubTopics,
    });
  } catch (error) {
    console.error("Error fetching pending SubTopics:", error);
    res.status(500).json({
      success: false,
      message: "Không thể lấy danh sách tiểu mục chờ duyệt.",
      error: error.message,
    });
  }
};

module.exports = {
  getListSubTopics,
  getListSubTopic,
  addSubTopic,
  updateSubTopic,
  deleteSubTopic,
  restoreSubTopic,
  toggleSubTopic,
  countPostsBySubTopic,
  changeSubTopicStatus,
  getPendingSubTopicsByUser,
};
