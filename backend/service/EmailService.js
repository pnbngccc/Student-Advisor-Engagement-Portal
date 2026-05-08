const nodemailer = require("nodemailer");
const dotenv = require("dotenv");
dotenv.config();

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USERNAME,
    pass: process.env.EMAIL_PASSWORD,
  },
});

const generateEmailContent = (userName, appointment, isForStudent = false) => {
  const formattedTime = new Date(appointment.appointment_time).toLocaleString(
    "vi-VN"
  );
  let otherParty = "Chưa xác định";

  try {
    if (isForStudent) {
      otherParty =
        appointment?.connection?.mentor?.user?.fullname ||
        "Cố vấn chưa xác định";
    } else {
      if (appointment?.participants && appointment.participants.length > 0) {
        otherParty = appointment.participants
          .map((p) => p?.student?.user?.fullname || "Sinh viên chưa xác định")
          .join(", ");
      } else {
        otherParty =
          appointment?.connection?.student?.user?.fullname ||
          "Sinh viên chưa xác định";
      }
    }
  } catch (err) {
    console.warn("Warning: Lỗi khi lấy thông tin người còn lại:", err);
  }

  // Nếu bị auto-cancel
  if (
    appointment.status === "cancelled" &&
    appointment.cancelReason ===
      "Buổi cố vấn của bạn đã đến giờ nhưng chưa có ai xác nhận!"
  ) {
    return `
    <p>Xin chào ${userName},</p>
    <p>Buổi cố vấn "<strong>${
      appointment.topic || "Chưa xác định"
    }</strong>" dự kiến vào lúc <strong>${formattedTime}</strong> đã bị <strong>hủy tự động do không có sinh viên xác nhận tham gia</strong>.</p>
    <p>Lý do: <strong>${appointment.cancelReason}</strong></p>
    <p>Không có sinh viên nào xác nhận tham gia trước giờ bắt đầu.</p>
    <p>Nếu bạn muốn, bạn có thể tạo một buổi cố vấn mới.</p>
    <p>Advisr kính gửi!</p>
  `;
  }

  // Nếu bị lỡ
  if (appointment.status === "missed") {
    return `
    <p>Xin chào ${userName},</p>
    <p>Buổi cố vấn "<strong>${
      appointment.topic || "Chưa xác định"
    }</strong>" dự kiến vào lúc <strong>${formattedTime}</strong> đã bị <strong>lỡ</strong> do không ai tham gia.</p>

    ${
      !isForStudent
        ? `<p>Vui lòng tạo lại buổi khác để đồng hành cùng sinh viên.</p>`
        : ``
    }

    <p>Advisr kính gửi!</p>
  `;
  }

  if (isForStudent) {
    return `
      <p>Xin chào ${userName},</p>
      <p>Bạn có một lịch hẹn với cố vấn <strong>${otherParty}</strong> vào lúc <strong>${formattedTime}</strong>.</p>
      <p>Hình thức: ${appointment.method || "Chưa xác định"}</p>
      <p>Phòng: ${appointment.meetingLink || "Chưa xác định"}</p>
${
  appointment.method === "offline"
    ? `<p>Địa điểm: ${appointment.location || "Chưa xác định"}</p>`
    : ""
}      <p>Chủ đề: ${appointment.topic || "Chưa xác định"}</p>
      <p>Vui lòng chuẩn bị và tham gia đúng giờ.</p>
      <p>Advisr kính gửi!</p>
    `;
  }

  const samePerson = otherParty.trim() === userName.trim();

  return `
    <p>Xin chào ${userName},</p>
    <p>Bạn có một lịch hẹn${
      samePerson ? "" : ` với sinh viên <strong>${otherParty}</strong>`
    } vào lúc <strong>${formattedTime}</strong>.</p>
    <p>Hình thức: ${appointment.method || "Chưa xác định"}</p>
    <p>Phòng: ${appointment.meetingLink || "Chưa xác định"}</p>
 ${
   appointment.method === "offline"
     ? `<p>Địa điểm: ${appointment.location || "Chưa xác định"}</p>`
     : ""
 }    <p>Chủ đề: ${appointment.topic || "Chưa xác định"}</p>
    <p>Vui lòng chuẩn bị và tham gia đúng giờ.</p>
    <p>Advisr kính gửi!</p>
  `;
};

const sendEmailService = async (
  email,
  userName,
  appointment,
  isForStudent = false
) => {
  const mailOptions = {
    from: `"Advisr" <${process.env.EMAIL_USERNAME}>`,
    to: email,
    subject: "Thông báo lịch hẹn",
    html: generateEmailContent(userName, appointment, isForStudent),
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent: %s", info.messageId);
    return { status: "success", message: "Email sent successfully" };
  } catch (error) {
    console.error("Error sending email:", error);
    throw error;
  }
};

module.exports = {
  sendEmailService,
  generateEmailContent,
};
