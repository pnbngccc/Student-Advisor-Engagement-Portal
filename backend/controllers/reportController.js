const {
  Appointments,
  Posts,
  Connections,
  Mentors,
  User,
  Students,
} = require("../model");
const fs = require("fs");
const PDFDocument = require("pdfkit");

const generateMentorReportPDF = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "mentor") {
      return res.status(403).send("Chỉ Mentor mới có thể tạo báo cáo.");
    }

    const mentor = await Mentors.findOne({ where: { userId: req.user.id } });
    if (!mentor)
      return res.status(404).send("Không tìm thấy thông tin Mentor.");

    const user = await User.findByPk(req.user.id);
    const totalConnections = await Connections.count({
      where: { mentorId: mentor.id },
    });
    const totalStudentRequests = await Appointments.count({
      where: {
        type: "student_request",
      },
      include: [
        {
          model: Connections,
          as: "connection",
          where: { mentorId: mentor.id },
        },
      ],
    });

    const totalMentorSessions = await Appointments.count({
      where: {
        userId: req.user.id,
        type: "mentor_session",
      },
    });

    if (!fs.existsSync("./reports")) fs.mkdirSync("./reports");

    const doc = new PDFDocument({
      size: "A4",
      margins: { top: 50, bottom: 50, left: 50, right: 50 },
    });
    const filePath = `./reports/mentor-report-${Date.now()}.pdf`;
    const writeStream = fs.createWriteStream(filePath);
    doc.pipe(writeStream);

    const FONT_REGULAR = "./fonts/times.ttf";
    const FONT_BOLD = "./fonts/timesbd.ttf";
    const getFont = (path, fallback) => {
      try {
        fs.accessSync(path, fs.constants.F_OK);
        return path;
      } catch {
        return fallback;
      }
    };
    const regularFont = getFont(FONT_REGULAR, "Helvetica");
    const boldFont = getFont(FONT_BOLD, "Helvetica-Bold");

    doc.rect(0, 0, doc.page.width, 80).fill("#4F81BD");
    doc.fillColor("white").font(boldFont).fontSize(22).text("BÁO CÁO", 0, 30, {
      align: "center",
    });
    doc
      .font(regularFont)
      .fontSize(11)
      .text(
        `Tháng ${new Date().getMonth() + 1}, ${new Date().getFullYear()}`,
        0,
        55,
        { align: "center" }
      );

    doc.moveDown(4);

    const leftX = 50;
    const rightX = 320;
    let startY = doc.y + 10;
    let lineHeight = 20;

    doc
      .fillColor("black")
      .font(boldFont)
      .fontSize(14)
      .text("THÔNG TIN MENTOR", leftX, startY);

    startY += 30;

    doc.font(regularFont).fontSize(11);

    doc.text(`Tên Mentor: ${user?.fullname || "N/A"}`, leftX, startY);
    doc.text(`ID Mentor: ${mentor.id || "N/A"}`, rightX, startY);

    startY += lineHeight;
    doc.text(`Chuyên ngành: ${mentor.specialization || "N/A"}`, leftX, startY);
    doc.text(
      `Ngày xuất báo cáo: ${new Date().toLocaleDateString("vi-VN")}`,
      rightX,
      startY
    );

    startY += lineHeight + 10;
    doc
      .moveTo(leftX, startY)
      .lineTo(550, startY)
      .strokeColor("#888")
      .lineWidth(1)
      .stroke();

    startY += 20;
    doc.font(boldFont).fontSize(14).text("TỔNG QUAN HIỆU SUẤT", leftX, startY);

    const colWidth = (doc.page.width - 100) / 3;
    const statsY = doc.y;
    let currentX = 50;

    const drawStatBox = (x, y, label, value, color) => {
      doc
        .roundedRect(x, y, colWidth - 20, 80, 10)
        .fillOpacity(0.15)
        .fill(color)
        .stroke(color);
      doc.fillOpacity(1);
      doc
        .fillColor(color)
        .font(boldFont)
        .fontSize(24)
        .text(value, x, y + 20, {
          width: colWidth - 20,
          align: "center",
        });
      doc
        .fillColor("black")
        .font(regularFont)
        .fontSize(11)
        .text(label, x, y + 55, {
          width: colWidth - 20,
          align: "center",
        });
    };

    drawStatBox(
      currentX,
      statsY,
      "Tổng số lần sinh viên đặt lịch",
      totalStudentRequests,
      "#4F81BD"
    );
    currentX += colWidth;

    drawStatBox(currentX, statsY, "Kết nối", totalConnections, "#C0504D");
    currentX += colWidth;
    drawStatBox(
      currentX,
      statsY,
      "Tổng số buổi cố vấn",
      totalMentorSessions,
      "#E6B800"
    );
    const { busyFree, completedSessions, workingHours } = req.body;

    doc.moveDown(5);

    doc
      .fillColor("#4F81BD")
      .font(boldFont)
      .fontSize(16)
      .text("1. TÌNH TRẠNG LỊCH HẸN", 50);
    doc.moveDown(0.5);
    doc.fillColor("black").font(regularFont).fontSize(12);
    const booked = busyFree?.booked || 0;
    const available = busyFree?.available || 0;
    doc.text(`• Lịch đã được đặt: ${booked} buổi`);
    doc.text(`• Lịch đang trống: ${available} buổi`);
    doc.moveDown(1.5);

    doc
      .fillColor("#4F81BD")
      .font(boldFont)
      .fontSize(16)
      .text("2. CÁC BUỔI ĐÃ HOÀN THÀNH", 50);
    doc.moveDown(0.5);

    doc
      .fillColor("black")
      .font(boldFont)
      .fontSize(12)
      .text(`Tổng thời gian ghi nhận: ${workingHours || 0} giờ`);
    doc.moveDown(0.5);

    doc.font(regularFont).fontSize(11);

    if (completedSessions && completedSessions.length > 0) {
      const startX = 50;
      let currentY = doc.y;

      doc.font(boldFont);
      doc.text("STT", startX, currentY, { width: 30 });
      doc.text("Thời gian", startX + 30, currentY, { width: 110 });
      doc.text("Nội dung", startX + 140, currentY, { width: 190 });
      doc.text("Loại", startX + 330, currentY, { width: 100 });
      doc.text("Thời lượng", startX + 430, currentY, {
        width: 70,
        align: "right",
      });

      doc.moveDown(0.5);
      doc.moveTo(startX, doc.y).lineTo(550, doc.y).strokeColor("#ccc").stroke();
      doc.moveDown(0.5);

      doc.font(regularFont);
      completedSessions.forEach((session, index) => {
        if (doc.y > 700) {
          doc.addPage();
          doc.moveDown(2);
        }

        const dateStr = session.appointment_time
          ? new Date(session.appointment_time).toLocaleDateString("vi-VN")
          : "N/A";
        const topicStr = session.topic || "Không có chủ đề";
        const typeStr =
          session.type === "mentor_session" ? "Cố vấn nhóm" : "Tư vấn 1-1";

        let duration = 0;
        if (
          session.schedule &&
          session.schedule.start_time &&
          session.schedule.end_time
        ) {
          const start = new Date(session.schedule.start_time);
          const end = new Date(session.schedule.end_time);
          const diff = (end - start) / (1000 * 60 * 60);
          duration = diff > 0 ? diff : 0;
        } else if (session.type === "mentor_session") {
          duration = 1.5;
        }

        currentY = doc.y;
        doc.text(`${index + 1}`, startX, currentY, { width: 30 });
        doc.text(dateStr, startX + 30, currentY, { width: 110 });
        doc.text(topicStr, startX + 140, currentY, {
          width: 190,
          align: "left",
        });
        doc.text(typeStr, startX + 330, currentY, { width: 100 });

        doc
          .font(boldFont)
          .text(`+${duration.toFixed(1)}h`, startX + 430, currentY, {
            width: 70,
            align: "right",
            color: "green",
          });
        doc.fillColor("black").font(regularFont);

        doc.moveDown(0.5);
      });
    } else {
      doc.text("Chưa có buổi cố vấn nào hoàn thành.");
    }

    doc.moveDown(2);

    const addChartsOnPage = (charts) => {
      doc.addPage();
      let y = 100;
      charts.forEach(({ title, imgBase64, size }) => {
        if (!imgBase64) return;
        doc.font(boldFont).fontSize(13).fillColor("#4F81BD").text(title, {
          align: "center",
        });
        const img = Buffer.from(imgBase64.split(",")[1], "base64");
        const chartWidth = 400;
        const xPos = (doc.page.width - chartWidth) / 2;
        doc.image(img, xPos, y, { width: chartWidth });
        y += size[1] + 60;
      });
    };

    addChartsOnPage([
      {
        title: "BIỂU ĐỒ LỊCH HẸN THEO NGÀY",
        imgBase64: req.body.apptLineChart,
        size: [400, 180],
      },
    ]);

    addChartsOnPage([
      {
        title: "BIỂU ĐỒ KẾT NỐI THEO NGÀY",
        imgBase64: req.body.connLineChart,
        size: [400, 180],
      },
    ]);
    if (req.body.mentorSessionChart) {
      addChartsOnPage([
        {
          title: "THỐNG KÊ BUỔI CỐ VẤN THEO TUẦN",
          imgBase64: req.body.mentorSessionChart,
          size: [400, 180],
        },
      ]);
    }

    doc.end();

    writeStream.on("finish", () => {
      res.download(filePath, (err) => {
        if (err) return res.status(500).send("Không thể gửi file PDF.");
        fs.unlink(filePath, (unlinkErr) => {
          if (unlinkErr) console.error("Lỗi xóa file:", unlinkErr);
        });
      });
    });
  } catch (error) {
    console.error("Lỗi tạo báo cáo PDF:", error);
    res.status(500).send("Đã xảy ra lỗi khi tạo báo cáo PDF.");
  }
};

const exportReport = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).send("Chỉ Admin mới có thể tạo báo cáo.");
    }

    const totalStudents = await Students.count();
    const totalMentors = await Mentors.count();
    const totalAppointments = await Appointments.count({
      where: { type: "student_request" },
      include: [
        {
          model: Connections,
          as: "connection",
          required: true,
          include: [
            {
              model: Students,
              as: "student",
              include: [{ model: User, as: "user" }],
            },
            {
              model: Mentors,
              as: "mentor",
              include: [{ model: User, as: "user" }],
            },
          ],
        },
      ],
    });

    const totalPosts = await Posts.count();
    const activePosts = await Posts.count({ where: { isActive: true } });
    const hiddenPosts = await Posts.count({ where: { isActive: false } });
    const {
      topMentorsList,
      latestAppointments,
      statsData,
      studentPieChart,
      mentorDoughnutChart,
    } = req.body;
    const now = new Date();

    if (!fs.existsSync("./reports")) fs.mkdirSync("./reports");

    const doc = new PDFDocument({
      size: "A4",
      margins: { top: 50, bottom: 50, left: 50, right: 50 },
    });
    const filePath = `./reports/admin-report-${Date.now()}.pdf`;
    const writeStream = fs.createWriteStream(filePath);
    doc.pipe(writeStream);

    const FONT_REGULAR = "./fonts/times.ttf";
    const FONT_BOLD = "./fonts/timesbd.ttf";

    const getFont = (path, fallback) => {
      try {
        fs.accessSync(path, fs.constants.F_OK);
        return path;
      } catch {
        return fallback;
      }
    };

    const regularFont = getFont(FONT_REGULAR, "Helvetica");
    const boldFont = getFont(FONT_BOLD, "Helvetica-Bold");

    doc.rect(0, 0, doc.page.width, 80).fill("#2E86C1");
    doc
      .fillColor("white")
      .font(boldFont)
      .fontSize(22)
      .text("BÁO CÁO HỆ THỐNG", 0, 30, { align: "center" });

    doc
      .font(regularFont)
      .fontSize(11)
      .text(`Ngày xuất: ${now.toLocaleDateString("vi-VN")}`, {
        align: "center",
      });

    doc.moveDown(3);

    const leftX = 50;
    const rightX = 320;
    let startY = doc.y + 10;
    let lineHeight = 20;

    doc
      .fillColor("black")
      .font(boldFont)
      .fontSize(14)
      .text("TỔNG QUAN", leftX, startY);

    startY += 30;

    doc.font(regularFont).fontSize(12);

    doc.text(`Tổng số sinh viên: ${totalStudents}`, leftX, startY);
    doc.text(`Tổng số cố vấn: ${totalMentors}`, rightX, startY);

    startY += lineHeight;
    doc.text(
      `Tổng số lịch hẹn của SV - CVHT: ${totalAppointments}`,
      leftX,
      startY
    );
    doc.text(`Ngày xuất: ${now.toLocaleDateString("vi-VN")}`, rightX, startY);

    startY += lineHeight;
    doc.text(`Tổng số bài viết trong diễn đàn: ${totalPosts}`, leftX, startY);
    doc.text(
      `Đang hiển thị: ${activePosts} | Bị ẩn: ${hiddenPosts}`,
      rightX,
      startY
    );

    doc.moveDown(3);

    if (topMentorsList && topMentorsList.length > 0) {
      doc.addPage();
      doc
        .fillColor("black")
        .font(boldFont)
        .fontSize(16)
        .text("TOP CỐ VẤN HOẠT ĐỘNG TÍCH CỰC", 50, 50);
      doc.moveDown(1);

      let y = doc.y;

      doc.fillColor("#2E86C1").rect(50, y, 495, 25).fill();
      doc.fillColor("white").font(boldFont).fontSize(11);
      doc.text("STT", 60, y + 7);
      doc.text("Họ và tên", 100, y + 7);
      doc.text("Giờ công", 440, y + 7, { align: "right", width: 100 });

      y += 25;

      doc.fillColor("black").font(regularFont);
      topMentorsList.forEach((m, i) => {
        if (y > 750) {
          doc.addPage();
          y = 50;
        }

        if (i % 2 === 0) doc.rect(50, y, 495, 25).fillColor("#f5f5f5").fill();

        doc.fillColor("black");
        doc.text(`${i + 1}`, 60, y + 7);
        doc.text(m.fullname || "N/A", 100, y + 7);
        doc.text(`${m.totalHours}h`, 440, y + 7, {
          align: "right",
          width: 100,
        });
        y += 25;
      });
      doc.moveDown(2);
    }

    if (doc.y > 600) doc.addPage();

    doc
      .fillColor("black")
      .font(boldFont)
      .fontSize(16)
      .text("THỐNG KÊ CHI TIẾT TRẠNG THÁI", 50, doc.y);

    doc.moveDown(0.5);

    if (statsData) {
      doc.font(regularFont).fontSize(12);
      doc.text(
        `• Tỉ lệ hủy trong tháng: ${statsData.cancellationRate}% (${statsData.canceledMonth} trên tổng số ${statsData.totalMonth} lượt)`
      );
      doc.moveDown(1);
    }

    let chartY = doc.y;
    if (chartY > 600) {
      doc.addPage();
      chartY = 50;
    }

    if (studentPieChart && mentorDoughnutChart) {
      try {
        const pieImg = Buffer.from(studentPieChart.split(",")[1], "base64");
        const doughImg = Buffer.from(
          mentorDoughnutChart.split(",")[1],
          "base64"
        );

        doc.image(pieImg, 50, chartY, { width: 230 });
        doc
          .fillColor("black")
          .font(boldFont)
          .fontSize(10)
          .text("Sinh viên đặt lịch", 50, chartY + 180, {
            width: 230,
            align: "center",
          });

        doc.image(doughImg, 310, chartY, { width: 230 });
        doc.text("Cố vấn tạo buổi", 310, chartY + 180, {
          width: 230,
          align: "center",
        });

        doc.y = chartY + 220;
      } catch (e) {
        console.log("Lỗi vẽ chart tròn:", e);
      }
    }

    if (latestAppointments && latestAppointments.length > 0) {
      doc.addPage();
      doc
        .fillColor("black")
        .font(boldFont)
        .fontSize(16)
        .text("LỊCH HẸN MỚI NHẤT", 50, 50);
      doc.moveDown(1);

      let y = doc.y;

      doc.fillColor("#2E86C1").rect(50, y, 495, 25).fill();
      doc.fillColor("white").font(boldFont).fontSize(10);

      doc.text("Sinh viên", 55, y + 8, { width: 100 });
      doc.text("Cố vấn", 160, y + 8, { width: 100 });
      doc.text("Thời gian", 265, y + 8, { width: 90 });
      doc.text("Loại", 360, y + 8, { width: 70 });
      doc.text("Trạng thái", 440, y + 8, { width: 100, align: "right" });

      y += 25;

      doc.fillColor("black").font(regularFont).fontSize(10);
      const statusMap = {
        pending: "Đang chờ",
        confirmed: "Đã xác nhận",
        in_progress: "Đang diễn ra",
        completed: "Hoàn thành",
        cancel_pending: "Chờ hủy",
        cancelled: "Đã hủy",
        rejected: "Từ chối",
        missed: "Trễ hẹn",
      };
      const typeMap = {
        student_request: "SV đặt",
        mentor_session: "Cố vấn tạo",
      };

      latestAppointments.forEach((appt, i) => {
        if (y > 750) {
          doc.addPage();
          y = 50;
        }

        if (i % 2 === 0) doc.rect(50, y, 495, 25).fillColor("#f5f5f5").fill();
        doc.fillColor("black");

        doc.text(appt.studentName || "N/A", 55, y + 8, {
          width: 100,
          ellipsis: true,
        });
        doc.text(appt.mentorName || "N/A", 160, y + 8, {
          width: 100,
          ellipsis: true,
        });
        doc.text(
          new Date(appt.time).toLocaleString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          }),
          265,
          y + 8,
          { width: 90, align: "center" }
        );
        doc.text(typeMap[appt.type] || "Khác", 360, y + 8, { width: 70 });
        doc.text(statusMap[appt.status] || appt.status, 440, y + 8, {
          width: 100,
          align: "right",
        });

        y += 25;
      });

      doc.y = y;
    }

    doc.y += 30;

    if (req.body.barChart) {
      const barImg = Buffer.from(req.body.barChart.split(",")[1], "base64");

      const img = doc.openImage(barImg);
      const maxWidth = 400;
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const finalWidth = img.width * scale;
      const finalHeight = img.height * scale;

      const spaceNeeded = 30 + 20 + finalHeight + 50;
      const spaceLeft = doc.page.height - doc.y;

      if (spaceLeft < spaceNeeded) {
        doc.addPage();
        doc.y = 50;
      }

      const title = "Số lượng buổi cố vấn & Sinh viên tham gia";
      const titleWidth = doc.widthOfString(title, { font: boldFont, size: 16 });
      const titleX = (doc.page.width - titleWidth) / 2;

      doc
        .font(boldFont)
        .fontSize(14)
        .fillColor("#2E86C1")
        .text(title, titleX, doc.y);

      doc.moveDown(2);

      const xPos = (doc.page.width - finalWidth) / 2;
      const yPos = doc.y;

      doc.image(barImg, xPos, yPos, {
        width: finalWidth,
        height: finalHeight,
      });

      doc.moveDown(2);
    }

    doc.end();

    writeStream.on("finish", () => {
      res.download(filePath, (err) => {
        if (err) return res.status(500).send("Không thể gửi file PDF.");
        fs.unlink(filePath, (unlinkErr) => {
          if (unlinkErr) console.error("Lỗi xóa file:", unlinkErr);
        });
      });
    });
  } catch (error) {
    console.error("Lỗi tạo báo cáo PDF:", error);
    res.status(500).send("Đã xảy ra lỗi khi tạo báo cáo PDF.");
  }
};

module.exports = { generateMentorReportPDF, exportReport };
