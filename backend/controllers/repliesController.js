const { Replies, Comments, User } = require("../model");
const { logAction } = require("../service/auditlog");

// Lấy danh sách tất cả reply (theo commentId)
const getListReply = async (req, res) => {
  try {
    const { commentId } = req.query;

    let whereClause = {};

    if (commentId) {
      whereClause.commentId = commentId;
    }

    if (!req.user || req.user.role !== "admin") {
      whereClause.isDeleted = false;
    }

    const replies = await Replies.findAll({
      where: whereClause,
      include: [
        { model: User, as: "user", attributes: ["id", "fullname", "avatar"] },
        {
          model: Comments,
          as: "comment",
          attributes: ["id", "content", "postId"],
        },
      ],
      order: [["createdAt", "ASC"]],
    });

    res.status(200).json({ success: true, data: replies });
  } catch (error) {
    console.error("Error fetching replies:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch replies.",
      error: error.message,
    });
  }
};

//  Lấy chi tiết 1 reply
const getListReplies = async (req, res) => {
  try {
    const reply = await Replies.findOne({
      where: { id: req.params.id, isDeleted: false },
      include: [
        { model: User, as: "user", attributes: ["id", "fullname", "avatar"] },
        {
          model: Comments,
          as: "comment",
          attributes: ["id", "content", "postId"],
        },
      ],
    });

    if (!reply) {
      return res
        .status(404)
        .json({ success: false, message: "Reply not found" });
    }

    res.status(200).json({ success: true, data: reply });
  } catch (error) {
    console.error("Error fetching reply:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch reply.",
      error: error.message,
    });
  }
};

const addReplies = async (req, res) => {
  try {
    const { commentId, content } = req.body;
    const userId = req.userId;

    if (!commentId || !content) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields (commentId, content).",
      });
    }

    const newReply = await Replies.create({
      commentId,
      userId,
      content,
      isDeleted: false,
      isActive: true,
    });

    await logAction(
      req,
      "Thêm reply",
      `Người dùng (ID: ${userId}) đã thêm reply cho comment (ID: ${commentId}).`
    );
    const replyWithUser = await Replies.findOne({
      where: { id: newReply.id },
      include: [
        { model: User, as: "user", attributes: ["id", "fullname", "avatar"] },
        {
          model: Comments,
          as: "comment",
          attributes: ["id", "content", "postId"],
        },
      ],
    });

    res.status(201).json({ success: true, data: replyWithUser });
  } catch (error) {
    console.error("Error adding reply:", error);
    res.status(500).json({
      success: false,
      message: "Failed to add reply.",
      error: error.message,
    });
  }
};

// Cập nhật reply
const updateReplies = async (req, res) => {
  try {
    const { content } = req.body;
    const reply = await Replies.findOne({
      where: { id: req.params.id, isDeleted: false },
    });

    if (!reply) {
      return res
        .status(404)
        .json({ success: false, message: "Reply not found" });
    }

    if (reply.userId !== req.userId) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    await reply.update({ content });

    await logAction(
      req,
      "Cập nhật reply",
      `Người dùng (ID: ${req.userId}) đã cập nhật reply (ID: ${reply.id}).`
    );
    res.status(200).json({ success: true, data: reply });
  } catch (error) {
    console.error("Error updating reply:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update reply.",
      error: error.message,
    });
  }
};

// Xóa reply
const deleteReplies = async (req, res) => {
  try {
    const reply = await Replies.findOne({
      where: { id: req.params.id, isDeleted: false },
    });

    if (!reply) {
      return res
        .status(404)
        .json({ success: false, message: "Reply not found" });
    }

    if (req.user.role !== "admin" && reply.userId !== req.userId) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    await reply.update({
      isDeleted: true,
      deletedBy: req.user.role,
    });

    await logAction(
      req,
      "Xóa reply",
      `Người dùng (ID: ${req.userId}, role: ${req.user.role}) đã xóa reply (ID: ${reply.id}).`
    );
    res.status(200).json({
      success: true,
      message: "Reply deleted successfully.",
    });
  } catch (error) {
    console.error("Error deleting reply:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete reply.",
      error: error.message,
    });
  }
};

// Khôi phục reply
const restoreReplies = async (req, res) => {
  try {
    const reply = await Replies.findByPk(req.params.id);

    if (!reply) {
      return res
        .status(404)
        .json({ success: false, message: "Reply not found" });
    }

    if (!reply.isDeleted) {
      return res.status(400).json({
        success: false,
        message: "Reply is not deleted.",
      });
    }

    if (req.user.role !== "admin") {
      return res
        .status(403)
        .json({ success: false, message: "Only admin can restore replies." });
    }

    await reply.update({ isDeleted: false, deletedBy: null });

    await logAction(
      req,
      "Khôi phục reply",
      `Admin (ID: ${req.userId}) đã khôi phục reply (ID: ${reply.id}).`
    );
    res.status(200).json({
      success: true,
      message: "Reply restored successfully.",
    });
  } catch (error) {
    console.error("Error restoring reply:", error);
    res.status(500).json({
      success: false,
      message: "Failed to restore reply.",
      error: error.message,
    });
  }
};
module.exports = {
  getListReply,
  getListReplies,
  addReplies,
  updateReplies,
  deleteReplies,
  restoreReplies,
};
