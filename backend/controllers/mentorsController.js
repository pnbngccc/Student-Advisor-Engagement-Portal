const { Mentors, User, Feedbacks } = require("../model");
const bcrypt = require("bcrypt");
const { Op } = require("sequelize");
const xlsx = require("xlsx");
const { logAction } = require("../service/auditlog");

const getListMentors = async (req, res) => {
  const { search } = req.query;
  const user = req.user;

  try {
    let whereClause = {};

    if (search) {
      whereClause["$user.fullname$"] = { [Op.like]: `%${search}%` };
    }

    if (!user || user.role === "mentor" || user.role === "student") {
      whereClause = { isDeleted: false };
    } else if (user.role === "admin") {
      whereClause = {};
    } else {
      whereClause = { isDeleted: false };
    }

    const mentors = await Mentors.findAll({
      where: whereClause,
      order: [["id", "ASC"]],
      include: [
        {
          model: User,
          as: "user",
          attributes: [
            "fullname",
            "avatar",
            "username",
            "email",
            "phone",
            "role",
          ],
        },
        {
          model: Feedbacks,
          as: "feedbacks",
          required: false,
          where: {
            type: "student_to_mentor",
            participantId: null,
          },
          attributes: ["rating"],
        },
      ],
    });

    const formatted = mentors.map((mentor) => {
      const ratings = mentor.feedbacks.map((f) => f.rating);

      const avgRating =
        ratings.length > 0
          ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)
          : null;

      return {
        ...mentor.toJSON(),
        rating: avgRating,
      };
    });

    res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    console.error("Error fetching mentors:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch mentors.",
      error: error.message,
    });
  }
};
const getListMentor = async (req, res) => {
  try {
    const mentorId = req.params.id;

    const mentor = await Mentors.findOne({
      where: { id: mentorId },
      include: [
        {
          model: User,
          as: "user",
          attributes: [
            "fullname",
            "avatar",
            "username",
            "email",
            "phone",
            "role",
          ],
        },
        {
          model: Feedbacks,
          as: "feedbacks",
          required: false,
          where: { type: "student_to_mentor" },
          attributes: ["rating", "note", "createdAt"],
        },
      ],
    });

    if (!mentor) {
      return res
        .status(404)
        .json({ success: false, message: "Mentor not found" });
    }

    const ratings = mentor.feedbacks.map((f) => f.rating);

    const avgRating =
      ratings.length > 0
        ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)
        : null;

    res.status(200).json({
      success: true,
      data: {
        ...mentor.toJSON(),
        rating: avgRating,
      },
    });
  } catch (error) {
    console.error("Error fetching mentor by ID:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch mentor.",
    });
  }
};

const addMentor = async (req, res) => {
  try {
    const {
      fullname,
      username,
      email,
      phone,
      degree,
      experienceYears,
      position,
      department,

      specialization,
      description,
    } = req.body;

    //   const avatarFile = req.file;

    if (
      !fullname ||
      !username ||
      !email ||
      !phone ||
      !degree ||
      !experienceYears ||
      !department ||
      !specialization ||
      !position
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Missing fields" });
    }

    const existingUser = await User.findOne({
      where: {
        [Op.or]: [{ username }, { email }],
      },
    });

    if (existingUser) {
      if (existingUser.username === username) {
        return res
          .status(400)
          .json({ success: false, message: "Username đã tồn tại" });
      }
      if (existingUser.email === email) {
        return res
          .status(400)
          .json({ success: false, message: "Email đã tồn tại" });
      }
    }

    const defaultPassword = "123";
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    // let avatarUrl = avatarFile ? avatarFile.path : null;
    const avatarUrl =
      "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg";

    const newUser = await User.create({
      fullname,
      username,
      email,
      phone,
      password: hashedPassword,
      avatar: avatarUrl,
      role: "mentor",
    });

    const newMentor = await Mentors.create({
      degree,
      experienceYears,

      specialization,
      description,
      position,
      department,
      userId: newUser.id,
    });

    await logAction(
      req,
      "Thêm cố vấn",
      `Cố vấn ${fullname} (ID: ${newMentor.id}) đã được thêm`
    );

    const mentorWithUser = await Mentors.findOne({
      where: { id: newMentor.id },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["fullname", "avatar", "email", "username", "phone"],
        },
      ],
    });

    res.status(201).json({ success: true, data: mentorWithUser });
  } catch (err) {
    console.error(" Error adding mentor:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateMentor = async (req, res) => {
  try {
    const mentorId = req.params.id;
    const {
      fullname,
      phone,
      username,
      email,
      degree,
      experienceYears,
      position,
      department,

      specialization,
      description,
      topic,
      goal,
    } = req.body;

    const avatarFile = req.file;

    const mentor = await Mentors.findOne({
      where: { id: mentorId },
      include: [{ model: User, as: "user" }],
    });
    if (!mentor)
      return res
        .status(404)
        .json({ success: false, message: "Mentor not found" });

    const avatarUrl = avatarFile ? avatarFile.path : mentor.user.avatar;

    await mentor.user.update({
      fullname,
      avatar: avatarUrl,
      phone,
      username,
      email,
    });
    await mentor.update({
      specialization,
      description,
      degree,
      experienceYears,
      topic,
      department,
      position,
      goal,
    });

    await logAction(
      req,
      "Cập nhật thông tin cố vấn",
      `Cố vấn ${fullname} (ID: ${mentorId}) đã được cập nhật`
    );

    res.status(200).json({ success: true, data: mentor });
  } catch (err) {
    console.error("Error updating mentor:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const deleteMentor = async (req, res) => {
  const mentorId = req.params.id?.trim();

  try {
    const mentor = await Mentors.findOne({
      where: { id: mentorId, isDeleted: false },
      include: [{ model: User, as: "user" }],
    });

    if (!mentor) {
      return res
        .status(404)
        .json({ success: false, message: "Mentor not found" });
    }

    if (mentor.user?.role !== "mentor") {
      return res.status(403).json({
        success: false,
        message: "Cannot delete this user because they are not a mentor.",
      });
    }

    await mentor.update({ isDeleted: true });

    await logAction(
      req,
      "Xóa cố vấn học tập",
      `Cố vấn học tập ${
        mentor.user?.fullname || mentorId
      } (ID: ${mentorId}) đã bị đánh dấu xóa`
    );

    res.status(200).json({
      success: true,
      message: "Mentor marked as deleted successfully.",
    });
  } catch (error) {
    console.error("Error deleting mentor:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete mentor",
      error: error.message,
    });
  }
};

const countMentors = async (req, res) => {
  try {
    const total = await Mentors.count({
      include: [
        {
          model: User,
          as: "user",
          where: { role: "mentor" },
        },
      ],
    });

    res.status(200).json({
      success: true,
      total,
    });
  } catch (error) {
    console.error("Error counting mentors:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to count mentors.",
      error: error.message,
    });
  }
};
//phục hồi
const restoreMentor = async (req, res) => {
  const mentorId = req.params.id?.trim();

  try {
    const mentor = await Mentors.findOne({
      where: { id: mentorId },
      include: [{ model: User, as: "user" }],
    });

    if (!mentor) {
      return res
        .status(404)
        .json({ success: false, message: "Mentor not found" });
    }

    if (!mentor.isDeleted) {
      return res.status(400).json({
        success: false,
        message: "This mentor has not been deleted, no need to restore.",
      });
    }

    await mentor.update({ isDeleted: false });

    await logAction(
      req,
      "Khôi phục cố vấn",
      `Cố vấn ${mentor.user.fullname} (ID: ${mentor.id}) đã được khôi phục.`
    );
    res.status(200).json({
      success: true,
      message: "Mentor restored successfully.",
    });
  } catch (error) {
    console.error("Error restoring mentor:", error);
    res.status(500).json({
      success: false,
      message: "Failed to restore mentor",
      error: error.message,
    });
  }
};

const exportMentorsToExcel = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admin is allowed to export the mentor list",
      });
    }

    const mentors = await Mentors.findAll({
      include: [
        {
          model: User,
          as: "user",
          attributes: ["fullname", "username", "email", "phone", "avatar"],
        },
      ],
    });

    const data = mentors.map((m) => ({
      MentorID: m.id,
      Fullname: m.user?.fullname || "",
      Username: m.user?.username || "",
      Email: m.user?.email || "",
      Phone: m.user?.phone || "",
      Degree: m.degree,
      ExperienceYears: m.experienceYears,
      Department: m.department,
      Position: m.position,
      Specialization: m.specialization,
    }));

    const ws = xlsx.utils.json_to_sheet(data);
    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, "Mentors");

    const fileName = "mentors.xlsx";
    xlsx.writeFile(wb, fileName);

    await logAction(
      req,
      "Xuất danh sách cố vấn",
      `Admin đã xuất danh sách cố vấn (${mentors.length} dòng)`
    );

    res.download(fileName);
  } catch (err) {
    console.error("Error exporting mentors:", err);
    res.status(500).json({ success: false, message: "Export failed" });
  }
};

module.exports = {
  getListMentors,
  addMentor,
  getListMentor,
  updateMentor,
  deleteMentor,
  countMentors,
  exportMentorsToExcel,
  restoreMentor,
};
