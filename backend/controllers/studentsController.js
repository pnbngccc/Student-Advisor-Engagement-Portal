const { Students, User, Mentors } = require("../model");
const bcrypt = require("bcrypt");
const { Op } = require("sequelize");
const xlsx = require("xlsx");
const { logAction } = require("../service/auditlog");

const getListStudents = async (req, res) => {
  const { search, mentorId } = req.query;

  try {
    const whereClause = {};

    if (search) {
      whereClause.id = { [Op.like]: `%${search}%` };
    }

    if (mentorId) {
      whereClause.mainMentorId = mentorId;
    }

    const students = await Students.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: "user",
          attributes: ["fullname", "username", "email", "phone", "avatar"],
        },
        {
          model: Mentors,
          as: "mainMentor",
          include: [{ model: User, as: "user", attributes: ["fullname"] }],
        },
      ],
    });

    res.status(200).json({
      success: true,
      data: students,
    });
  } catch (error) {
    console.error("Error fetching students:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch students.",
      error: error.message,
    });
  }
};

// Lấy 1 sinh viên cụ thể (kèm cố vấn học tập)
const getListStudent = async (req, res) => {
  try {
    const studentId = req.params.id?.trim();

    let student = await Students.findOne({
      where: { userId: studentId },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["fullname", "username", "email", "phone", "avatar"],
        },
        {
          model: Mentors,
          as: "mainMentor",
          include: [
            {
              model: User,
              as: "user",
              attributes: ["fullname", "email", "phone", "avatar"],
            },
          ],
        },
      ],
    });
    if (!student) {
      student = await Students.findOne({
        where: { id: studentId },
        include: [
          {
            model: User,
            as: "user",
            attributes: ["fullname", "username", "email", "phone", "avatar"],
          },
          {
            model: Mentors,
            as: "mainMentor",
            include: [
              {
                model: User,
                as: "user",
                attributes: ["fullname", "email", "phone", "avatar"],
              },
            ],
          },
        ],
      });
    }

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student not found" });
    }

    return res.status(200).json({ success: true, data: student });
  } catch (error) {
    console.error("Error fetching student:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch student.",
      error: error.message,
    });
  }
};

const addStudent = async (req, res) => {
  try {
    const {
      id,
      fullname,
      username,
      email,
      phone,
      major,
      gpa,
      credits_completed,
      credits_total,
    } = req.body;

    // const avatarFile = req.file;

    if (
      !id ||
      !fullname ||
      !username ||
      !email ||
      !phone ||
      !major ||
      !gpa ||
      !credits_completed ||
      !credits_total
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Missing fields" });
    }
    const existingStudent = await Students.findByPk(id);
    if (existingStudent)
      return res
        .status(400)
        .json({ success: false, message: "MSSV đã tồn tại" });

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

    // let avatarUrl = avatarFile ? avatarFile.path : null;

    const hashedPassword = await bcrypt.hash("123", 10);

    const avatarUrl =
      "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg";

    const newUser = await User.create({
      fullname,
      username,
      email,
      phone,
      avatar: avatarUrl,
      role: "student",
      password: hashedPassword,
    });

    const newStudent = await Students.create({
      id,
      major,
      userId: newUser.id,
      gpa,
      credits_completed,
      credits_total,
    });

    const studentWithUser = await Students.findOne({
      where: { id: newStudent.id },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["fullname", "username", "email", "phone", "avatar"],
        },
      ],
    });

    await logAction(
      req,
      "Thêm sinh viên",
      `Sinh viên ${fullname} (MSSV: ${newStudent.id}) đã được thêm`
    );
    res.status(201).json({ success: true, data: studentWithUser });
  } catch (err) {
    console.error("Error adding student:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateStudent = async (req, res) => {
  try {
    const studentId = req.params.id;

    const {
      fullname,
      phone,
      username,
      email,
      major,
      topic,
      goal,
      mentor_note,
      gpa,
      credits_completed,
      credits_total,
    } = req.body;

    const avatarFile = req.file;

    const student = await Students.findOne({
      where: { id: studentId },
      include: [{ model: User, as: "user" }],
    });

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student not found" });
    }

    const avatarUrl = avatarFile ? avatarFile.path : student.user.avatar;

    await student.user.update({
      fullname,
      phone,
      username,
      email,
      avatar: avatarUrl,
    });

    const updateData = {
      major,
      topic,
      goal,
      gpa,
      credits_completed,
      credits_total,
    };

    if (mentor_note && req.user.role === "mentor") {
      updateData.mentor_note = mentor_note;
    }

    await student.update(updateData);

    await logAction(
      req,
      "Cập nhật sinh viên",
      `Sinh viên ${fullname} (MSSV: ${student.id}) đã được cập nhật`
    );
    res.status(200).json({ success: true, data: student });
  } catch (err) {
    console.error("Error updating student:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const deleteStudent = async (req, res) => {
  const studentId = req.params.id?.trim();

  try {
    const student = await Students.findOne({
      where: { id: studentId, isDeleted: false },
      include: [{ model: User, as: "user" }],
    });

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student not found" });
    }

    if (student.user?.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Cannot delete this user because they are not a student.",
      });
    }

    await student.update({ isDeleted: true });

    await logAction(
      req,
      "Xóa sinh viên",
      `Sinh viên ${student.user?.fullname}  (MSSV: ${student.id}) đã bị đánh dấu xóa`
    );
    res.status(200).json({
      success: true,
      message: "Student marked as deleted successfully.",
    });
  } catch (error) {
    console.error("Error deleting student:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete student",
      error: error.message,
    });
  }
};
//phục hồi
const restoreStudent = async (req, res) => {
  const studentId = req.params.id?.trim();

  try {
    const student = await Students.findOne({
      where: { id: studentId },
      include: [{ model: User, as: "user" }],
    });

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: "Student not found" });
    }

    if (!student.isDeleted) {
      return res.status(400).json({
        success: false,
        message: "This student has not been deleted, no need to restore.",
      });
    }

    await student.update({ isDeleted: false });

    await logAction(
      req,
      "Khôi phục sinh viên",
      `Sinh viên ${student.user.fullname}  (MSSV: ${student.id}) đã được khôi phục.`
    );
    res.status(200).json({
      success: true,
      message: "Student restored successfully.",
    });
  } catch (error) {
    console.error("Error restoring student:", error);
    res.status(500).json({
      success: false,
      message: "Failed to restore student",
      error: error.message,
    });
  }
};

const countStudents = async (req, res) => {
  try {
    const total = await Students.count({
      include: [
        {
          model: User,
          as: "user",
          where: { role: "student" },
        },
      ],
    });

    res.status(200).json({
      success: true,
      total,
    });
  } catch (error) {
    console.error("Error counting students:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to count students.",
      error: error.message,
    });
  }
};

// const importStudents = async (req, res) => {
//   try {
//     if (!req.file)
//       return res
//         .status(400)
//         .json({ success: false, message: "No file uploaded" });

//     const workbook = xlsx.readFile(req.file.path);
//     const sheetName = workbook.SheetNames[0];
//     const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], {
//       defval: "",
//     });

//     // --- DEBUG: In ra dòng đầu tiên để xem máy đọc được tên cột là gì ---
//     if (data.length > 0) {
//       console.log("============ KIỂM TRA TÊN CỘT ============");
//       console.log("Dữ liệu dòng đầu tiên:", data[0]);
//       console.log("Các tên cột máy đọc được:", Object.keys(data[0]));
//       console.log("==========================================");
//     } else {
//       return res.json({ success: false, message: "File Excel rỗng!" });
//     }
//     // -------------------------------------------------------------------

//     let imported = 0;
//     let skipped = 0;

//     for (let [index, row] of data.entries()) {
//       // SỬA: Map linh hoạt cả chữ thường và chữ hoa (id hoặc ID, fullname hoặc Fullname...)
//       const id = String(row["id"] || row["ID"] || row["MSSV"] || "").trim();
//       const fullname = String(
//         row["fullname"] || row["Fullname"] || row["Họ tên"] || ""
//       ).trim();
//       const username = String(row["username"] || row["Username"] || "").trim();
//       const email = String(row["email"] || row["Email"] || "").trim();
//       const phone = String(row["phone"] || row["Phone"] || "").trim();
//       const major = String(row["major"] || row["Major"] || "").trim();

//       // DEBUG: In ra nếu thiếu dữ liệu
//       if (!id || !fullname || !username || !email) {
//         console.log(
//           `Dòng ${
//             index + 2
//           } bị bỏ qua do THIẾU DỮ LIỆU. ID: ${id}, Tên: ${fullname}`
//         );
//         skipped++;
//         continue;
//       }

//       // Kiểm tra trùng MSSV
//       const existingStudent = await Students.findByPk(id);
//       if (existingStudent) {
//         console.log(`Dòng ${index + 2} bị bỏ qua do TRÙNG MSSV: ${id}`);
//         skipped++;
//         continue;
//       }

//       // Kiểm tra trùng Username/Email bên User
//       const existingUser = await User.findOne({ where: { username } });
//       if (existingUser) {
//         console.log(
//           `Dòng ${index + 2} bị bỏ qua do TRÙNG USERNAME: ${username}`
//         );
//         skipped++;
//         continue;
//       }

//       // Tạo dữ liệu
//       try {
//         const hashedPassword = await bcrypt.hash("123", 10);
//         const newUser = await User.create({
//           fullname,
//           username,
//           email,
//           phone,
//           role: "student",
//           avatar: null,
//           password: hashedPassword,
//         });

//         await Students.create({
//           id,
//           userId: newUser.id,
//           major,
//         });

//         imported++;
//       } catch (err) {
//         console.error(`Lỗi khi tạo dòng ${index + 2}:`, err.message);
//         skipped++;
//       }
//     }

//     // Xóa file tạm
//     try {
//       require("fs").unlinkSync(req.file.path);
//     } catch (e) {}

//     console.log(`KẾT QUẢ: Thêm ${imported}, Bỏ qua ${skipped}`);

//     await logAction(
//       req,
//       "Import sinh viên",
//       `Người dùng ${req.user.username} đã import danh sách sinh viên.`
//     );
//     res.status(200).json({
//       success: true,
//       message: `Import thành công. Đã thêm: ${imported}, Bỏ qua: ${skipped}`,
//     });
//   } catch (err) {
//     console.error("Error importing students:", err);
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// Gán CVHT cho sinh viên

const importStudents = async (req, res) => {
  try {
    if (!req.file)
      return res
        .status(400)
        .json({ success: false, message: "Vui lòng upload file Excel/CSV" });

    const workbook = xlsx.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], {
      defval: "",
    });

    let imported = 0;
    let skipped = 0;
    let errors = []; // Mảng chứa danh sách lỗi để báo về Client

    for (let [index, row] of data.entries()) {
      const rowIndex = index + 2; // +2 vì index bắt đầu từ 0 và Excel có dòng tiêu đề

      const id = String(row["id"] || row["ID"] || row["MSSV"] || "").trim();
      const fullname = String(
        row["fullname"] || row["Fullname"] || row["Họ tên"] || ""
      ).trim();
      const username = String(row["username"] || row["Username"] || "").trim();
      const email = String(row["email"] || row["Email"] || "").trim();
      const phone = String(
        row["phone"] || row["Phone"] || row["SĐT"] || ""
      ).trim();
      const major = String(
        row["major"] || row["Major"] || row["Chuyên ngành"] || ""
      ).trim();

      // Validate dữ liệu thiếu
      if (!id || !fullname || !username || !email) {
        errors.push(
          `Dòng ${rowIndex}: Thiếu thông tin bắt buộc (MSSV, Tên, User hoặc Email).`
        );
        skipped++;
        continue;
      }

      // --- KIỂM TRA TRÙNG MSSV ---
      const existingStudent = await Students.findByPk(id);
      if (existingStudent) {
        // Thay vì update, ta báo lỗi
        errors.push(
          `Dòng ${rowIndex}: MSSV "${id}" đã tồn tại trong hệ thống.`
        );
        skipped++;
        continue;
      }

      // --- KIỂM TRA TRÙNG USERNAME/EMAIL ---
      const existingUser = await User.findOne({
        where: { [Op.or]: [{ username }, { email }] },
      });

      if (existingUser) {
        errors.push(
          `Dòng ${rowIndex}: Username "${username}" hoặc Email "${email}" đã được sử dụng.`
        );
        skipped++;
        continue;
      }

      // --- THÊM MỚI ---
      try {
        const hashedPassword = await bcrypt.hash("123", 10);

        // Lấy GPA/Tín chỉ (nếu có)
        const gpa = row["gpa"] || row["GPA"] || 0;
        const credits_completed =
          row["credits_completed"] || row["CreditsCompleted"] || 0;
        const credits_total =
          row["credits_total"] || row["CreditsTotal"] || 155;

        const newUser = await User.create({
          fullname,
          username,
          email,
          phone,
          role: "student",
          avatar: null,
          password: hashedPassword,
        });

        await Students.create({
          id,
          userId: newUser.id,
          major,
          gpa,
          credits_completed,
          credits_total,
        });

        imported++;
      } catch (err) {
        errors.push(`Dòng ${rowIndex}: Lỗi hệ thống khi thêm (${err.message})`);
        skipped++;
      }
    }

    // Xóa file tạm
    try {
      require("fs").unlinkSync(req.file.path);
    } catch (e) {}

    await logAction(
      req,
      "Import sinh viên",
      `Import: ${imported} thành công, ${skipped} lỗi.`
    );

    // Trả về kết quả kèm danh sách lỗi (errors)
    res.status(200).json({
      success: true,
      message: `Đã xử lý xong. Thêm mới: ${imported}. Có ${errors.length} dòng lỗi.`,
      imported,
      skipped,
      errors: errors, // Trả mảng lỗi về frontend
    });
  } catch (err) {
    console.error("Error importing students:", err);
    if (req.file)
      try {
        require("fs").unlinkSync(req.file.path);
      } catch (e) {}
    res.status(500).json({ success: false, message: err.message });
  }
};
const assignMentorToStudent = async (req, res) => {
  try {
    const { studentId, mentorId } = req.body;

    if (!studentId || !mentorId)
      return res
        .status(400)
        .json({ success: false, message: "Missing studentId or mentorId" });

    const student = await Students.findByPk(studentId);
    if (!student)
      return res
        .status(404)
        .json({ success: false, message: "Student not found" });

    await student.update({ mainMentorId: mentorId });

    await logAction(
      req,
      "Gán cố vấn học tập",
      `Admin đã gán CVHT (ID: ${mentorId}) cho sinh viên ${student.id}`
    );
    res.status(200).json({
      success: true,
      message: "Mentor assigned successfully",
      data: student,
    });
  } catch (error) {
    console.error("Error assigning mentor:", error);
    res.status(500).json({
      success: false,
      message: "Unable to assign mentor",
      error,
    });
  }
};
const exportStudentsToExcel = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admin is allowed to export the student list",
      });
    }

    const students = await Students.findAll({
      include: [
        {
          model: User,
          as: "user",
          attributes: ["fullname", "username", "email", "phone"],
        },
        {
          model: Mentors,
          as: "mainMentor",
          include: [{ model: User, as: "user", attributes: ["fullname"] }],
        },
      ],
    });

    const xlsx = require("xlsx");
    const data = students.map((s) => ({
      MSSV: s.id,
      Fullname: s.user.fullname,
      Username: s.user.username,
      Email: s.user.email,
      Phone: s.user.phone,
      Major: s.major,
      Mentor: s.mainMentor?.user?.fullname || "",
      GPA: s.gpa,
      CreditsCompleted: s.credits_completed,
      CreditsTotal: s.credits_total,
    }));

    const ws = xlsx.utils.json_to_sheet(data);
    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, "Students");

    const fileName = "students.xlsx";
    xlsx.writeFile(wb, fileName);

    await logAction(
      req,
      "Xuất danh sách sinh viên",
      `Admin đã xuất danh sách cố vấn (${students.length} dòng)`
    );
    res.download(fileName);
  } catch (err) {
    console.error("Error exporting students:", err);
    res.status(500).json({ success: false, message: "Export failed" });
  }
};

const getStudentProgress = async (req, res) => {
  try {
    const studentId = req.params.id;
    const student = await Students.findOne({ where: { id: studentId } });
    if (!student)
      return res
        .status(404)
        .json({ success: false, message: "Student not found" });

    const creditsLeft = student.credits_total - student.credits_completed;

    res.status(200).json({
      success: true,
      data: {
        creditsCompleted: student.credits_completed,
        creditsTotal: student.credits_total,
        creditsLeft,
        gpa: student.gpa,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getListStudents,
  addStudent,
  getListStudent,
  updateStudent,
  deleteStudent,
  countStudents,
  importStudents,
  assignMentorToStudent,
  exportStudentsToExcel,
  restoreStudent,
  getStudentProgress,
};
