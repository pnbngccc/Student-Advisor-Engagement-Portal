const {
  Posts,
  User,
  Comments,
  Replies,
  SubTopics,
  Topics,
} = require("../model");
const { createNotification } = require("../service/notificationService");
const { logAction } = require("../service/auditlog");

const { Op } = require("sequelize");

// Lấy danh sách comment (theo postId)
const getListComments = async (req, res) => {
  try {
    const { postId } = req.query;
    const user = req.user;

    let whereClause = {};
    if (postId) whereClause.postId = postId;

    if (!user || user.role === "student" || user.role === "mentor") {
      whereClause.isDeleted = false;
    } else if (user.role === "admin") {
    } else {
      whereClause.isDeleted = false;
    }
    console.log("User role when fetching comments:", user?.role);

    const comments = await Comments.findAll({
      where: whereClause,
      include: [
        { model: User, as: "user", attributes: ["fullname", "avatar"] },
        { model: Posts, as: "post", attributes: ["id", "title"] },
      ],
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({ success: true, data: comments });
  } catch (error) {
    console.error("Error fetching comments:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch comments.",
      error: error.message,
    });
  }
};

// Lấy chi tiết 1 comment
const getListComment = async (req, res) => {
  try {
    const comment = await Comments.findOne({
      where: { id: req.params.id },
      include: [
        { model: User, as: "user", attributes: ["fullname", "avatar"] },
        { model: Posts, as: "post", attributes: ["id", "title"] },
      ],
    });

    if (!comment) {
      return res
        .status(404)
        .json({ success: false, message: "Comment not found" });
    }

    res.status(200).json({ success: true, data: comment });
  } catch (error) {
    console.error("Error fetching comment:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch comment.",
      error: error.message,
    });
  }
};

// Thêm comment
const addComment = async (req, res) => {
  try {
    const { postId, content } = req.body;
    const userId = req.userId;

    if (!postId || !content) {
      return res
        .status(400)
        .json({ success: false, message: "Missing required fields" });
    }

    const newComment = await Comments.create({
      postId,
      userId,
      content,
      isActive: true,
      isDeleted: false,
    });
    await logAction(
      req,
      "Thêm bình luận",
      `${req.user.role} ${req.user.fullname} đã thêm bình luận mới vào bài viết ID: ${postId}`
    );
    const commentWithUser = await Comments.findOne({
      where: { id: newComment.id },
      include: [
        { model: User, as: "user", attributes: ["fullname", "avatar"] },
      ],
    });

    res.status(201).json({ success: true, data: commentWithUser });
  } catch (error) {
    console.error("Error adding comment:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Cập nhật comment
const updateComment = async (req, res) => {
  try {
    const commentId = req.params.id;
    const { content } = req.body;
    const userId = req.userId;

    const comment = await Comments.findByPk(commentId);
    if (!comment || comment.isDeleted)
      return res
        .status(404)
        .json({ success: false, message: "Comment not found" });

    if (comment.userId !== userId)
      return res.status(403).json({
        success: false,
        message: "Not authorized to edit this comment",
      });

    await comment.update({ content });
    await logAction(
      req,
      "Cập nhật bình luận",
      `${req.user.role} ${req.user.fullname} đã chỉnh sửa bình luận ID: ${comment.id}`
    );

    res.status(200).json({ success: true, data: comment });
  } catch (error) {
    console.error("Error updating comment:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Xóa comment
const deleteComment = async (req, res) => {
  try {
    const userId = req.userId;
    const userRole = req.user.role;
    const comment = await Comments.findByPk(req.params.id);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    if (userRole !== "admin" && comment.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this comment",
      });
    }

    const deletedBy = userRole === "admin" ? "admin" : "user";
    await comment.update({ isDeleted: true, deletedBy });

    if (deletedBy === "admin") {
      await Replies.update(
        { isDeleted: true, deletedBy: "admin" },
        {
          where: {
            commentId: comment.id,
            isDeleted: false,
          },
        }
      );
    }
    await logAction(
      req,
      "Xóa bình luận",
      `${req.user.role} ${req.user.fullname} đã xóa bình luận ID: ${comment.id}`
    );

    res.status(200).json({
      success: true,
      message: "Comment deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting comment:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Phục hồi comment
const restoreComment = async (req, res) => {
  try {
    const userRole = req.user.role;
    const userId = req.userId;
    const comment = await Comments.findByPk(req.params.id);

    if (!comment)
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });

    if (!comment.isDeleted)
      return res.status(400).json({
        success: false,
        message: "Comment is not deleted",
      });

    if (userRole === "student" || userRole === "mentor") {
      if (comment.userId !== userId) {
        return res.status(403).json({
          success: false,
          message: "Not authorized to restore this comment",
        });
      }
      if (comment.deletedBy !== "user") {
        return res.status(403).json({
          success: false,
          message: "You can only restore comments deleted by yourself",
        });
      }
    } else if (userRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized to restore comments",
      });
    }

    await comment.update({ isDeleted: false, deletedBy: null });

    if (userRole === "admin") {
      await Replies.update(
        { isDeleted: false, deletedBy: null },
        {
          where: { commentId: comment.id, deletedBy: "admin" },
        }
      );
    }
    await logAction(
      req,
      "Khôi phục bình luận",
      `${req.user.role} ${req.user.fullname} đã khôi phục bình luận ID: ${comment.id}`
    );

    res.status(200).json({
      success: true,
      message: "Comment restored successfully",
    });
  } catch (error) {
    console.error("Error restoring comment:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

//Đếm tổng số bình luận
const getCommentCount = async (req, res) => {
  try {
    const { postId } = req.query;
    if (!postId)
      return res
        .status(400)
        .json({ success: false, message: "Missing postId" });

    const commentCount = await Comments.count({
      where: { postId, isDeleted: false },
    });

    const allComments = await Comments.findAll({
      where: { postId, isDeleted: false },
      attributes: ["id"],
    });

    const commentIds = allComments.map((c) => c.id);

    let replyCount = 0;
    if (commentIds.length > 0) {
      replyCount = await Replies.count({
        where: { commentId: { [Op.in]: commentIds }, isDeleted: false },
      });
    }

    const total = commentCount + replyCount;

    res.status(200).json({
      success: true,
      postId,
      commentCount,
      replyCount,
      total,
    });
  } catch (error) {
    console.error("Error counting comments:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to count comments." });
  }
};
const toggleCommentVisibility = async (req, res) => {
  try {
    const comment = await Comments.findByPk(req.params.id, {
      include: [
        {
          model: Posts,
          as: "post",
          attributes: ["title"],
          include: [
            {
              model: SubTopics,
              as: "subTopic",
              attributes: ["title"],
              include: [{ model: Topics, as: "topic", attributes: ["title"] }],
            },
          ],
        },
      ],
    });

    if (!comment)
      return res
        .status(404)
        .json({ success: false, message: "Comment not found" });

    const userId = req.userId;
    comment.isActive = !comment.isActive;

    //  Lấy thông tin bài viết - mục - chủ đề
    const postTitle = comment?.post?.title || "bài viết không xác định";
    const subtopicTitle =
      comment?.post?.subTopic?.title || "mục con không xác định";
    const topicTitle =
      comment?.post?.subTopic?.topic?.title || "chủ đề không xác định";

    const context = `chủ đề: ${topicTitle}, mục: ${subtopicTitle}, bài viết: ${postTitle}`;

    let message, action;

    if (!comment.isActive) {
      comment.reasonForHiding = req.body.reasonForHiding || "";
      action = "Ẩn bình luận";
      message = `Bình luận ${comment.content} của bạn tại ${context} đã bị ẩn bởi quản trị viên. Lý do: ${comment.reasonForHiding}`;
    } else {
      comment.reasonForHiding = null;
      action = "Hiển thị bình luận";
      message = `Bình luận  ${comment.content} của bạn tại ${context} đã được hiển thị lại bởi quản trị viên.`;
    }

    await comment.save();

    await createNotification(
      comment.userId,
      message,
      "moderation",
      null,
      req.io
    );

    await logAction(
      req,
      action,
      `${action} - Bình luận ID: ${comment.id} (${context})`
    );
    res.status(200).json({ success: true, data: comment });
  } catch (error) {
    console.error("Error toggling comment visibility:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getListComments,
  getListComment,
  addComment,
  updateComment,
  deleteComment,
  getCommentCount,
  toggleCommentVisibility,
  restoreComment,
};
