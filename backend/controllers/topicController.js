const { Topics, SubTopics } = require("../model");
const { logAction } = require("../service/auditlog");

// Lấy danh sách topic

const getListTopics = async (req, res) => {
  const user = req.user;

  try {
    let whereClause = {};

    if (!user || user.role === "mentor" || user.role === "student") {
      whereClause = { isActive: true, isDeleted: false };
    } else if (user.role === "admin") {
      whereClause = {};
    } else {
      whereClause = { isActive: true, isDeleted: false };
    }
    const topics = await Topics.findAll({
      where: whereClause,

      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({
      success: true,
      data: topics,
    });
  } catch (error) {
    console.error("Error fetching topics:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch topics.",
      error: error.message,
    });
  }
};

// Lấy 1 topic theo ID
const getListTopic = async (req, res) => {
  try {
    const topicId = req.params.id;
    const topic = await Topics.findOne({
      where: { id: topicId },
    });

    if (!topic)
      return res
        .status(404)
        .json({ success: false, message: "Topic not found" });

    res.status(200).json({ success: true, data: topic });
  } catch (error) {
    console.error("Error fetching topic:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch topic.",
      error: error.message,
    });
  }
};

// Thêm topic mới
const addTopic = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res
        .status(403)
        .json({ success: false, message: "Access denied. Admin only." });
    }
    const { title } = req.body;

    if (!title) {
      return res
        .status(400)
        .json({ success: false, message: "Missing required fields" });
    }

    const newTopic = await Topics.create({
      title,
      view: 0,
    });

    await logAction(
      req,
      "Thêm chủ đề",
      `Chủ đề ${title} (ID: ${newTopic.id}) đã được thêm`
    );
    res.status(201).json({ success: true, data: newTopic });
  } catch (error) {
    console.error("Error adding topic:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Cập nhật topic
const updateTopic = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res
        .status(403)
        .json({ success: false, message: "Access denied. Admin only." });
    }
    const topicId = req.params.id;
    const { title } = req.body;

    const topic = await Topics.findOne({ where: { id: topicId } });

    if (!topic) {
      return res
        .status(404)
        .json({ success: false, message: "Topic not found" });
    }

    await topic.update({ title });

    await logAction(
      req,
      "Cập nhật chủ đề",
      `Chủ đề ${title} (ID: ${topic.id}) đã được cập nhật`
    );
    res.status(200).json({ success: true, data: topic });
  } catch (error) {
    console.error("Error updating topic:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update topic.",
      error: error.message,
    });
  }
};

// Xoá topic
const deleteTopic = async (req, res) => {
  const topicId = req.params.id;

  try {
    if (req.user.role !== "admin") {
      return res
        .status(403)
        .json({ success: false, message: "Access denied. Admin only." });
    }

    const topic = await Topics.findOne({
      where: { id: topicId, isDeleted: false },
    });
    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found or already deleted",
      });
    }

    await topic.update({ isDeleted: true, isActive: false });

    await logAction(
      req,
      "Xóa chủ đề",
      `Chủ đề ${topic.title} (ID: ${topic.id}) đã bị đánh dấu xoá`
    );
    res.status(200).json({
      success: true,
      message: "Topic soft-deleted successfully",
      topic,
    });
  } catch (error) {
    console.error("Error deleting topic:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
//phục hồi
const restoreTopic = async (req, res) => {
  const topicId = req.params.id;

  try {
    if (req.user.role !== "admin") {
      return res
        .status(403)
        .json({ success: false, message: "Access denied. Admin only." });
    }

    const topic = await Topics.findOne({ where: { id: topicId } });
    if (!topic) {
      return res
        .status(404)
        .json({ success: false, message: "Topic not found" });
    }

    if (!topic.isDeleted) {
      return res.status(400).json({
        success: false,
        message: "This topic has not been deleted, no need to restore.",
      });
    }

    await topic.update({ isDeleted: false, isActive: true });

    await logAction(
      req,
      "Khôi phục chủ đề",
      `Chủ đề ${topic.title} (ID: ${topic.id}) đã được khôi phục.`
    );
    res.status(200).json({
      success: true,
      message: "Topic restored successfully",
      data: topic,
    });
  } catch (error) {
    console.error("Error restoring topic:", error);
    res.status(500).json({
      success: false,
      message: "Failed to restore topic",
      error: error.message,
    });
  }
};

// Ẩn/hiện
const toggleTopic = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }
    const topicId = req.params.id;

    const topic = await Topics.findOne({ where: { id: topicId } });
    if (!topic)
      return res
        .status(404)
        .json({ success: false, message: "Topic not found" });

    const newStatus = !topic.isActive;

    await topic.update({ isActive: newStatus });

    await logAction(
      req,
      newStatus ? "Hiện lại chủ đề" : "Ẩn chủ đề",
      `Chủ đề ${topic.title} (ID: ${topic.id}) đã được ${
        newStatus ? "hiển thị lại" : "ẩn"
      }`
    );
    res.status(200).json({
      success: true,
      message: `Topic ${newStatus ? "restored" : "hidden"} successfully`,
      topic,
    });
  } catch (error) {
    console.error("Error updating topic status:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update topic status.",
      error: error.message,
    });
  }
};

// Tăng lượt xem cho topic
const increaseView = async (req, res) => {
  try {
    const topicId = req.params.id;
    const topic = await Topics.findByPk(topicId);
    if (!topic) {
      return res
        .status(404)
        .json({ success: false, message: "Topic not found" });
    }

    topic.view = (topic.view || 0) + 1;
    await topic.save();

    res.status(200).json({
      success: true,
      message: "View count increased",
      data: { id: topic.id, view: topic.view },
    });
  } catch (error) {
    console.error("Error increasing topic view:", error);
    res.status(500).json({
      success: false,
      message: "Failed to increase view count.",
      error: error.message,
    });
  }
};
// Đếm số SubTopic thuộc một Topic
const countSubTopicsByTopic = async (req, res) => {
  try {
    const topicId = req.params.id;
    const total = await SubTopics.count({ where: { topicId } });

    res.status(200).json({
      success: true,
      topicId,
      total_subTopic: total,
    });
  } catch (error) {
    console.error("Error counting subtopics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to count subtopics.",
      error: error.message,
    });
  }
};

module.exports = {
  addTopic,
  updateTopic,
  getListTopics,
  getListTopic,
  deleteTopic,
  increaseView,
  countSubTopicsByTopic,
  toggleTopic,
  restoreTopic,
};
