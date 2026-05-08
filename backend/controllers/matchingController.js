const { Students, Mentors, User, Connections } = require("../model");
const { Op } = require("sequelize");
const { logAction } = require("../service/auditlog");

// Lấy danh sách sinh viên đã matching với 1 mentor
const getMatchingStudentsByMentor = async (req, res) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json({ success: false, message: "User not authenticated" });
    }

    if (req.user.role !== "mentor") {
      return res
        .status(403)
        .json({ success: false, message: "Only mentor can view this" });
    }

    const mentor = await Mentors.findOne({ where: { userId: req.user.id } });
    if (!mentor) {
      return res
        .status(404)
        .json({ success: false, message: "Mentor not found" });
    }

    const connections = await Connections.findAll({
      where: { mentorId: mentor.id },
      include: [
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

    res.json({ success: true, data: connections });
  } catch (err) {
    console.error("Error fetching matching for mentor:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

function removeAccents(str) {
  return str
    ? str
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
    : "";
}

// Mapping các major <-> specialization tương đương
const majorMapping = {
  cntt: [
    "công nghệ thông tin",
    "cntt",
    "it",
    "information technology",
    "tin học",
    "khoa học máy tính",
    "computer science",
    "hệ thống thông tin",
    "information systems",
    "kỹ thuật phần mềm",
    "software engineering",
    "khoa học dữ liệu",
    "data science",
    "phát triển phần mềm",
    "software development",
    "phân tích dữ liệu",
    "data analysis",
    "lập trình",
    "programming",
    "quản lý dự án phần mềm",
    "an toàn thông tin",
    "cyber security",
    "mạng máy tính",
    "computer networks",
    "kỹ thuật máy tính",
    "computer engineering",
    "công nghệ phần mềm",
    "software technology",
    "công nghệ web",
    "web technology",
  ],
  "công nghệ thông tin": [
    "công nghệ thông tin",
    "cntt",
    "it",
    "information technology",
    "tin học",
    "khoa học máy tính",
    "computer science",
    "hệ thống thông tin",
    "information systems",
    "kỹ thuật phần mềm",
    "software engineering",
    "khoa học dữ liệu",
    "data science",
    "phát triển phần mềm",
    "software development",
    "phân tích dữ liệu",
    "data analysis",
    "lập trình",
    "programming",
    "quản lý dự án phần mềm",
    "an toàn thông tin",
    "cyber security",
    "mạng máy tính",
    "computer networks",
    "kỹ thuật máy tính",
    "computer engineering",
    "công nghệ phần mềm",
    "software technology",
    "công nghệ web",
    "web technology",
  ],

  "ai & ml": [
    "trí tuệ nhân tạo",
    "ai",
    "machine learning",
    "học máy",
    "deep learning",
    "học sâu",
    "xử lý ngôn ngữ tự nhiên",
    "natural language processing",
    "thị giác máy tính",
    "computer vision",
    "trí tuệ nhân tạo ứng dụng",
    "ứng dụng ai",
  ],

  iot: [
    "internet of things",
    "iot",
    "hệ thống nhúng",
    "embedded systems",
    "thiết bị thông minh",
    "smart devices",
  ],

  "data & cloud": [
    "cơ sở dữ liệu",
    "database",
    "hệ quản trị cơ sở dữ liệu",
    "database management",
    "cloud computing",
    "điện toán đám mây",
    "dữ liệu lớn",
    "big data",
    "phân tích dữ liệu",
    "data analytics",
  ],

  "network & security": [
    "mạng máy tính",
    "networking",
    "bảo mật thông tin",
    "information security",
    "an ninh mạng",
    "network security",
    "cybersecurity",
  ],
};

function isSimilarMajor(studentMajor, mentorSpec) {
  if (!studentMajor || !mentorSpec) return false;

  const stu = removeAccents(studentMajor);
  const men = removeAccents(mentorSpec);

  if (stu === men) return true;
  if (men.includes(stu) || stu.includes(men)) return true;

  for (const [key, aliases] of Object.entries(majorMapping)) {
    const normalizedAliases = aliases.map(removeAccents);
    const inGroupStu =
      normalizedAliases.includes(stu) || removeAccents(key) === stu;
    const inGroupMen =
      normalizedAliases.includes(men) || removeAccents(key) === men;

    if (inGroupStu && inGroupMen) {
      return true;
    }
  }

  return false;
}

const matchMentor = async (req, res) => {
  const {
    studentId,
    major,
    topic,
    goal,
    previousMentorId,
    displayedMentorIds = [],
  } = req.body;

  try {
    const student = await Students.findByPk(studentId);
    if (!student) {
      console.log("Student not found:", studentId);
      return res.status(404).json({ message: "Student not found" });
    }

    const stuMajor = major || student.major;
    const stuTopic = topic || student.topic;
    const stuGoal = goal || student.goal;

    console.log("Student data dùng để match:", {
      id: student.id,
      major: stuMajor,
      topic: stuTopic,
      goal: stuGoal,
    });

    const existingConnections = await Connections.findAll({
      where: {
        studentId: student.id,
        status: {
          [Op.in]: ["pending", "accepted"],
        },
      },
      attributes: ["mentorId", "status"],
    });

    const connectedMentorIds = existingConnections.map((c) => c.mentorId);
    const connectionStatuses = existingConnections.reduce((acc, c) => {
      acc[c.mentorId] = c.status;
      return acc;
    }, {});

    console.log(
      "Connected/Pending mentor IDs for student:",
      connectedMentorIds
    );

    let excludedMentorIds = [...displayedMentorIds, ...connectedMentorIds];

    if (previousMentorId && !excludedMentorIds.includes(previousMentorId)) {
      excludedMentorIds.push(previousMentorId);
    }

    let mentors = await Mentors.findAll({
      include: [
        { model: User, as: "user", attributes: ["fullname", "avatar"] },
      ],
    });

    let availableMentors = mentors.filter(
      (m) => !excludedMentorIds.includes(m.id) && m.topic && m.goal
    );

    console.log("Available mentors after filtering (excluded):");
    availableMentors.forEach((m) =>
      console.log(`- ${m.user?.fullname} | ${m.specialization} | ID: ${m.id}`)
    );

    if (
      availableMentors.length === 0 &&
      (displayedMentorIds.length > 0 || connectedMentorIds.length > 0)
    ) {
      console.log("Không còn mentor hợp lệ, reset danh sách và tìm lại từ đầu");

      availableMentors = mentors.filter(
        (m) => !connectedMentorIds.includes(m.id)
      );

      if (availableMentors.length === 0) {
        return res.json({
          message: "Không còn cố vấn nào phù hợp hoặc chưa kết nối.",
          mentors: [],
          isReset: true,
        });
      }
      excludedMentorIds = [...connectedMentorIds];
    }

    const scoredMentors = availableMentors.map((mentor) => {
      let score = 0;

      if (isSimilarMajor(stuMajor, mentor.specialization)) {
        score += 10;
      }

      const mTopic = removeAccents(mentor.topic);
      const mSpec = removeAccents(mentor.specialization);
      const sTopic = removeAccents(stuTopic);

      if (
        stuTopic &&
        (mTopic.includes(sTopic) ||
          sTopic.includes(mTopic) ||
          mSpec.includes(sTopic))
      ) {
        score += 5;
      }

      if (score === 0) return { mentor, score: 0 };

      if (
        stuGoal &&
        mentor.goal &&
        removeAccents(mentor.goal).includes(removeAccents(stuGoal))
      ) {
        score += 1;
      }

      return { mentor, score };
    });

    const matchedMentors = scoredMentors
      .filter((m) => m.score > 0)
      .sort((a, b) => b.score - a.score);

    if (matchedMentors.length === 0) {
      console.log("Không tìm thấy mentor nào phù hợp (score = 0)");
      return res.json({
        message: "Không có cố vấn phù hợp với tiêu chí hiện tại",
        mentors: [],
        isReset:
          (displayedMentorIds.length > 0 || connectedMentorIds.length > 0) &&
          availableMentors.length === 0,
      });
    }

    console.log("Danh sách mentor phù hợp (đã lọc và sắp xếp):");

    matchedMentors.forEach(({ mentor, score }) =>
      console.log(`→ ${mentor.user?.fullname} | Score: ${score}`)
    );

    const maxScore = Math.max(...matchedMentors.map((m) => m.score));
    const topMentors = matchedMentors.filter((m) => m.score === maxScore);
    const selectedMentor =
      topMentors[Math.floor(Math.random() * topMentors.length)].mentor;

    await logAction(
      req,
      "Gợi ý cố vấn",
      `Sinh viên ${student.id} được gợi ý cố vấn ${selectedMentor.id} (${selectedMentor.user.fullname})`
    );

    const mentorsWithStatus = matchedMentors.map(({ mentor, score }) => ({
      id: mentor.id,
      fullname: mentor.user?.fullname,
      avatar: mentor.user?.avatar,
      specialization: mentor.specialization,
      topic: mentor.topic,
      goal: mentor.goal,
      score,
      connectionStatus: connectionStatuses[mentor.id] || null,
    }));

    return res.json({
      message: "Danh sách cố vấn gợi ý cho sinh viên",
      mentors: mentorsWithStatus,
      selectedMentor: {
        id: selectedMentor.id,
        fullname: selectedMentor.user?.fullname,
        avatar: selectedMentor.user?.avatar,
        specialization: selectedMentor.specialization,
        topic: selectedMentor.topic,
        goal: selectedMentor.goal,
        score: maxScore,
      },
    });
  } catch (err) {
    console.error("Server error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = { matchMentor, getMatchingStudentsByMentor };
