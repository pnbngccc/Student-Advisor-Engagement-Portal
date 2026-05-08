const { User, Students, Mentors, AuditLogs } = require("../model");
const bcrypt = require("bcrypt");
const { Op } = require("sequelize");

const getListUsers = async (req, res) => {
  const { search } = req.query;

  try {
    const whereClause = search
      ? {
          fullname: {
            [Op.like]: `%${search}%`,
          },
        }
      : {};
    const users = await User.findAll({
      where: whereClause,
    });

    res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    console.error("Error fetching users:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch users.",
      error: error.message,
    });
  }
};

const getListUser = async (req, res) => {
  try {
    const userId = req.params.id;
    const user = await User.findOne({
      where: { id: userId },
      include: [
        {
          model: Students,
          as: "student",
          attributes: ["major", "id", "topic", "goal"],
        },
        {
          model: Mentors,
          as: "mentor",
          attributes: [
            "degree",
            "specialization",
            "description",
            "position",
            "topic",
            "experienceYears",
            "department",
            "goal",
          ],
        },
      ],
    });

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error("Error fetching user by ID:", error);
    res.status(500).json({ success: false, message: "Failed to fetch user." });
  }
};

const updateUser = async (req, res) => {
  const userId = req.params.id?.trim();
  const currentUserId = req.user?.id;

  if (!userId || !currentUserId) {
    return res.status(403).json({ message: "Not Authorized" });
  }

  try {
    const existingUser = await User.findOne({ where: { id: userId } });
    if (!existingUser)
      return res.status(404).json({ message: "User not found" });

    const currentUserRole = req.isAdmin ? "Admin" : "User";
    if (currentUserRole !== "Admin" && userId !== currentUserId.toString()) {
      return res
        .status(403)
        .json({ message: "Not Authorized to update this user" });
    }

    const {
      oldPassword,
      password,
      major,
      degree,
      position,
      topic,
      goal,
      specialization,
      experienceYears,
      description,
      department,
      phone,
      fullname,
      email,
      username,
      ...otherInputs
    } = req.body;
    const noNumberRegex = /^[^0-9]+$/;

    if (fullname !== undefined && fullname.trim() === "") {
      return res
        .status(400)
        .json({ success: false, message: "Họ tên không được để trống" });
    }

    if (username !== undefined && username.trim() === "") {
      return res
        .status(400)
        .json({ success: false, message: "Username không được để trống" });
    }

    if (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res
          .status(400)
          .json({ success: false, message: "Email không hợp lệ" });
      }
    }

    if (phone) {
      const phoneRegex = /^0\d{9}$/;
      if (!phoneRegex.test(phone)) {
        return res.status(400).json({
          success: false,
          message:
            "Số điện thoại không hợp lệ (Phải có 10 số và bắt đầu bằng số 0)",
        });
      }
    }
    if (existingUser.role === "student") {
      const studentUpdate = {};
      if (major !== undefined) {
        if (!major.trim())
          return res
            .status(400)
            .json({ message: "Chuyên ngành không được để trống" });
        if (!noNumberRegex.test(major))
          return res
            .status(400)
            .json({ message: "Chuyên ngành không được chứa số" });
        studentUpdate.major = major;
      }
      if (topic !== undefined) {
        if (!topic.trim())
          return res
            .status(400)
            .json({ message: "Chủ đề không được để trống" });
        studentUpdate.topic = topic;
      }
      if (goal !== undefined) {
        if (!goal.trim())
          return res
            .status(400)
            .json({ message: "Mục tiêu không được để trống" });
        studentUpdate.goal = goal;
      }

      if (Object.keys(studentUpdate).length > 0) {
        await Students.update(studentUpdate, { where: { userId } });
      }
    }
    if (existingUser.role === "mentor") {
      const mentorUpdate = {};
      if (position !== undefined) {
        if (!position.trim())
          return res
            .status(400)
            .json({ message: "Chức danh không được để trống" });
        mentorUpdate.position = position;
      }
      if (specialization !== undefined) {
        if (!specialization.trim())
          return res
            .status(400)
            .json({ message: "Chuyên môn không được để trống" });
        mentorUpdate.specialization = specialization;
      }
      if (department !== undefined) {
        if (!department.trim())
          return res
            .status(400)
            .json({ message: "Phòng ban không được để trống" });
        mentorUpdate.department = department;
      }
      if (description !== undefined) {
        if (!description.trim())
          return res.status(400).json({ message: "Mô tả không được để trống" });
        mentorUpdate.description = description;
      }
      // Các trường khác tương tự...
      if (degree) mentorUpdate.degree = degree;
      if (experienceYears) mentorUpdate.experienceYears = experienceYears;
      if (topic) mentorUpdate.topic = topic;
      if (goal) mentorUpdate.goal = goal;

      if (Object.keys(mentorUpdate).length > 0) {
        await Mentors.update(mentorUpdate, { where: { userId } });
      }
    }

    const updateData = {
      fullname,
      phone,
      ...otherInputs,
    };

    if (password) {
      if (!req.isAdmin) {
        if (!oldPassword) {
          return res
            .status(400)
            .json({ message: "Old password is required to change password" });
        }

        const isMatch = await bcrypt.compare(
          oldPassword,
          existingUser.password
        );

        if (!isMatch) {
          return res.status(400).json({ message: "Old password is incorrect" });
        }
      }

      updateData.password = await bcrypt.hash(password, 10);

      await AuditLogs.create({
        action: "Đổi mật khẩu",
        userId: currentUserId,
        details: `User (ID: ${userId}, fullname: ${existingUser.fullname}) đã đổi mật khẩu.`,
      });
    }

    if (req.file && req.file.path) {
      updateData.avatar = req.file.path;
    }

    const [rowsUpdated] = await User.update(updateData, {
      where: { id: userId },
    });

    if (rowsUpdated > 0) {
      await AuditLogs.create({
        action: "Cập nhật hồ sơ",
        userId: currentUserId,
        details: `Người dùng (ID: ${userId}, fullname: ${existingUser.fullname}) đã cập nhật hồ sơ cá nhân.`,
      });
    }

    if (rowsUpdated === 0) {
      return res.status(400).json({ message: "Failed to update user" });
    }

    if (existingUser.role === "student") {
      await Students.update({ major, topic, goal }, { where: { userId } });
    }

    if (existingUser.role === "mentor") {
      await Mentors.update(
        {
          degree,
          specialization,
          description,
          position,
          topic,
          goal,
          experienceYears,
          department,
        },
        { where: { userId } }
      );
    }

    const updatedUser = await User.findOne({
      where: { id: userId },
      include: [
        {
          model: Students,
          as: "student",
          attributes: ["major", "id", "goal", "topic"],
        },
        {
          model: Mentors,
          as: "mentor",
          attributes: [
            "degree",
            "specialization",
            "description",
            "position",
            "experienceYears",
            "department",
            "topic",
            "goal",
          ],
        },
      ],
    });

    res.status(200).json({ success: true, data: updatedUser });
  } catch (err) {
    console.error("Error updating user:", err);
    res.status(500).json({
      success: false,
      message: "Failed to update user",
      error: err.message,
    });
  }
};

const deleteUser = async (req, res) => {
  const userId = req.params.id?.trim();

  try {
    const deletedUser = await User.destroy({ where: { id: userId } });

    if (!deletedUser) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    res
      .status(200)
      .json({ success: true, message: "User deleted successfully" });
  } catch (error) {
    console.error("Error deleting user:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete user",
      error: error.message,
    });
  }
};

module.exports = {
  getListUsers,
  getListUser,
  updateUser,
  deleteUser,
};
