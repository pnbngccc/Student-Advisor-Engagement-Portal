const { Posts, User, SubTopics, Mentors } = require("../model");
const { Op } = require("sequelize");
const { createNotification } = require("../service/notificationService");
const { logAction } = require("../service/auditlog");

const getListPosts = async (req, res) => {
  const { search } = req.query;
  const user = req.user;

  try {
    let whereClause = {};

    if (search) {
      whereClause.title = { [Op.like]: `%${search}%` };
    }

    if (!user || (user.role !== "admin" && user.role !== "mentor")) {
      whereClause.isActive = true;
    } else if (user.role === "mentor") {
      whereClause.isActive = true;
    }

    const posts = await Posts.findAll({
      where: whereClause,
      include: [
        { model: User, as: "user", attributes: ["fullname", "avatar", "role"] },
        {
          model: SubTopics,
          as: "subTopic",
          attributes: ["id", "title", "topicId"],
        },
      ],
    });

    res.status(200).json({
      success: true,
      data: posts,
    });
  } catch (error) {
    console.error("Error fetching posts:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch posts.",
      error: error.message,
    });
  }
};

// Lấy chi tiết 1 bài viết
const getListPost = async (req, res) => {
  try {
    const postId = req.params.id;

    const post = await Posts.findOne({
      where: { id: postId },
      include: [
        { model: User, as: "user", attributes: ["fullname", "avatar", "role"] },
        { model: SubTopics, as: "subTopic", attributes: ["title", "topicId"] },
      ],
    });

    if (!post) {
      return res
        .status(404)
        .json({ success: false, message: "Post not found" });
    }

    res.status(200).json({
      success: true,
      message: "Lấy thông tin bài viết thành công.",
      data: post,
    });
  } catch (error) {
    console.error("Error fetching post by ID:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch post.",
      error: error.message,
    });
  }
};

// Tạo bài viết (student hoặc mentor đều được)
const addPost = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Bạn cần đăng nhập để tạo bài viết",
      });
    }

    const { title, short_text, content, subTopicId } = req.body;

    if (!title || !content || !subTopicId) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }
    const newPost = await Posts.create({
      title,
      short_text,
      content,
      subTopicId,
      userId: req.user.id,
      view: 0,
      isActive: true,
    });

    await logAction(
      req,
      "Thêm bài viết",
      `${req.user.role} ${req.user.fullname} đã tạo bài viết: ${title}`
    );
    res.status(201).json({
      success: true,
      message: "Tạo bài viết thành công!",
      data: newPost,
    });
  } catch (error) {
    console.error("Lỗi khi tạo post:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi tạo bài viết",
      error: error.message,
    });
  }
};

// Cập nhật bài viết

const updatePost = async (req, res) => {
  try {
    const postId = req.params.id;
    const { title, short_text, content, subTopicId } = req.body;

    const user = req.user;

    const post = await Posts.findOne({ where: { id: postId } });
    if (!post) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy bài viết." });
    }

    if (user.role !== "admin" && user.id !== post.userId) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền sửa bài viết này.",
      });
    }

    await post.update({
      title,
      short_text,
      content,
      subTopicId,
    });

    await logAction(
      req,
      "Cập nhật bài viết",
      `${user.role} ${user.fullname} đã cập nhật bài viết ${title} (ID: ${post.id}).`
    );

    res.status(200).json({
      success: true,
      message: "Cập nhật bài viết thành công.",
      data: post,
    });
  } catch (error) {
    console.error("Lỗi khi cập nhật bài viết:", error);
    res.status(500).json({
      success: false,
      message: "Không thể cập nhật bài viết.",
      error: error.message,
    });
  }
};

const deletePost = async (req, res) => {
  const postId = req.params.id;

  try {
    const user = req.user;

    const post = await Posts.findOne({
      where: { id: postId, isDeleted: false },
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy bài viết hoặc bài viết đã bị xóa.",
      });
    }

    if (
      user.role !== "admin" &&
      user.role !== "mentor" &&
      user.id !== post.userId
    ) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền xóa bài viết này.",
      });
    }

    await post.update({ isDeleted: true, isActive: false });

    await logAction(
      req,
      "Xóa bài viết",
      `${user.role} ${user.fullname} đã xóa bài viết ${post.title} (ID: ${post.id}).`
    );

    res.status(200).json({
      success: true,
      message: "Bài viết đã được xóa mềm thành công.",
      post,
    });
  } catch (error) {
    console.error("Lỗi khi xóa bài viết:", error);
    res.status(500).json({
      success: false,
      message: "Không thể xóa bài viết.",
      error: error.message,
    });
  }
};

// Đếm bài viết của mentor
const countPostsByMentor = async (req, res) => {
  const subTopicId = req.user.id;

  try {
    if (req.user.role !== "mentor") {
      return res.status(403).json({
        success: false,
        message: "Only mentors can view their posts",
      });
    }

    const mentor = await Mentors.findOne({ where: { userId: subTopicId } });
    if (!mentor) {
      return res
        .status(404)
        .json({ success: false, message: "Mentor not found" });
    }

    const totalPosts = await Posts.count({ where: { userId: subTopicId } });

    res.status(200).json({
      success: true,
      mentorId: mentor.id,
      totalPosts,
    });
  } catch (err) {
    console.error("Error counting mentor posts:", err);
    res.status(500).json({
      success: false,
      message: "Failed to count posts for mentor",
      error: err.message,
    });
  }
};
//phục hồi
const restorePost = async (req, res) => {
  const postId = req.params.id;

  try {
    if (req.user.role !== "admin") {
      return res
        .status(403)
        .json({ success: false, message: "Access denied. Admin only." });
    }

    const post = await Posts.findOne({ where: { id: postId } });
    if (!post) {
      return res
        .status(404)
        .json({ success: false, message: "Post not found" });
    }

    if (!post.isDeleted) {
      return res.status(400).json({
        success: false,
        message: "Bài viết này chưa bị xóa, không cần khôi phục.",
      });
    }

    await post.update({ isDeleted: false, isActive: true });

    await logAction(
      req,
      "Khôi phục bài viết",
      `Bài viết ${post.title} (ID: ${post.id}) đã được khôi phục.`
    );
    res.status(200).json({
      success: true,
      message: "Khôi phục bài viết thành công.",
      data: post,
    });
  } catch (error) {
    console.error("Error restoring post:", error);
    res.status(500).json({
      success: false,
      message: "Failed to restore post",
      error: error.message,
    });
  }
};
// Ẩn hoặc hiển thị lại bài viết
const hideOrShowPost = async (req, res) => {
  try {
    const postId = req.params.id;
    const { reasonHide } = req.body;
    const user = req.user;

    if (user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Chỉ admin mới có thể ẩn hoặc hiển thị lại bài viết.",
      });
    }

    const post = await Posts.findByPk(postId, {
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "fullname", "email", "role"],
        },
      ],
    });

    if (!post) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy bài viết." });
    }

    const newIsActive = !post.isActive;

    await post.update({
      isActive: newIsActive,
      reasonHide: newIsActive ? null : reasonHide || "Không có lý do cụ thể",
    });

    const message = newIsActive
      ? `Bài viết ${post.title} của bạn đã được hiển thị lại.`
      : `Bài viết ${post.title} của bạn đã bị ẩn. Lý do: ${
          reasonHide || "Không có lý do cụ thể"
        }`;

    await createNotification(post.user.id, message, "moderation", null, req.io);

    await logAction(
      req,
      newIsActive ? "Hiện lại bài viết" : "Ẩn bài viết",
      `${newIsActive ? "Hiển thị lại" : "Ẩn"} bài viết ID: ${postId} - ${
        post.title
      }${!newIsActive ? ` | Lý do: ${reasonHide || "Không có"}` : ""}`
    );
    res.status(200).json({
      success: true,
      message: `Post ${newIsActive ? "restored" : "hidden"} successfully.`,
      post,
    });
  } catch (error) {
    console.error("Lỗi khi ẩn/hiển thị bài viết:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi thay đổi trạng thái bài viết",
      error: error.message,
    });
  }
};
// Đếm tổng số bài viết
const countAllPosts = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Chỉ admin mới có thể xem tổng số bài viết.",
      });
    }

    const totalPosts = await Posts.count();
    const activePosts = await Posts.count({ where: { isActive: true } });
    const hiddenPosts = await Posts.count({ where: { isActive: false } });

    res.status(200).json({
      success: true,
      totalPosts,
      activePosts,
      hiddenPosts,
    });
  } catch (error) {
    console.error("Lỗi khi đếm tổng số bài viết:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi đếm bài viết.",
      error: error.message,
    });
  }
};

module.exports = {
  getListPosts,
  getListPost,
  addPost,
  updatePost,
  deletePost,
  countPostsByMentor,
  hideOrShowPost,
  countAllPosts,
  restorePost,
};
