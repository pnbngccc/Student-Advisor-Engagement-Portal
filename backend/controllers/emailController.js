const { sendEmailService } = require("../service/EmailService.js");
const { logAction } = require("../service/auditlog");

const sendEmail = async (req, res) => {
  try {
    const { email, userName, appointment, isForStudent } = req.body;

    if (!email || !appointment || !userName) {
      return res.status(400).json({
        status: "err",
        message: "Email, userName và appointment data đều bắt buộc",
      });
    }

    const response = await sendEmailService(
      email,
      userName,
      appointment,
      isForStudent
    );

    await logAction(
      req,
      "Gửi email thông báo lịch hẹn",
      `Người dùng ${userName} (${
        req.user?.id
      }) đã gửi email tới ${email} về buổi hẹn "${appointment?.topic || "N/A"}"`
    );
    return res.status(200).json(response);
  } catch (error) {
    console.error("Error sending email:", error);
    await AuditLogs.create({
      action: "Lỗi gửi email",
      userId: req.user?.id || null,
      details: `Lỗi khi gửi email tới ${req.body?.email}: ${error.message}`,
    });
    return res.status(500).json({
      status: "err",
      message: "Failed to send email",
      error: error.message,
    });
  }
};

module.exports = {
  sendEmail,
};
