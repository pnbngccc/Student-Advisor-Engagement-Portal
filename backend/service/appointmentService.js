const {
  Appointments,
  Schedules,
  Connections,
  Mentors,
  Students,
  User,
  AppointmentParticipants,
  sequelize,
} = require("../model");
const { Op } = require("sequelize");

const dayjs = require("dayjs");
const utc = require("dayjs/plugin/utc");
const timezone = require("dayjs/plugin/timezone");
dayjs.extend(utc);
dayjs.extend(timezone);
const { createNotification } = require("../service/notificationService");

const createStudentAppointment = async ({
  user,
  connectionId,
  appointment_time,
  note,
  topic,
  location,
  scheduleId,
  method,
  io,
}) => {
  if (!connectionId) {
    throw new Error("ConnectionId is required for student request");
  }

  if (!method || !["online", "offline"].includes(method)) {
    throw new Error("Vui lòng chọn phương thức");
  }

  const appointmentDateTime = dayjs(appointment_time)
    .tz("Asia/Ho_Chi_Minh")
    .format("YYYY-MM-DD HH:mm:ss");
  const wasRejected = await Appointments.findOne({
    where: {
      userId: user.id,
      appointment_time: appointmentDateTime,
      status: { [Op.in]: ["rejected", "cancelled"] },
    },
  });

  if (wasRejected) {
    throw new Error(
      "Bạn không thể đặt lại khung giờ mà bạn đã bị hủy hoặc từ chối trước đó."
    );
  }

  let schedule = null;
  if (scheduleId) {
    schedule = await Schedules.findByPk(scheduleId);

    if (!schedule || schedule.isDeleted) {
      throw new Error("Lịch không tồn tại hoặc đã bị xóa.");
    }

    const existingAppointment = await Appointments.findOne({
      where: {
        scheduleId: scheduleId,
        status: { [Op.in]: ["pending", "confirmed"] },
      },
    });

    if (existingAppointment) {
      throw new Error("Khung giờ này đã được đặt trước đó.");
    }

    await schedule.update({ status: "booked" });
  }

  const studentHasConflict = await Appointments.findOne({
    where: {
      userId: user.id,
      appointment_time: appointmentDateTime,
      status: { [Op.in]: ["pending", "confirmed", "in_progress"] },
    },
  });

  if (studentHasConflict) {
    throw new Error("Bạn đã có buổi hẹn khác vào thời điểm này.");
  }

  let newAppointment;
  try {
    newAppointment = await Appointments.create({
      type: "student_request",
      connectionId,
      appointment_time: appointmentDateTime,
      note,
      location,
      topic,
      status: "pending",
      userId: user.id,
      scheduleId,
      method,
      meetingLink: null,
    });
  } catch (err) {
    if (err.name === "SequelizeUniqueConstraintError") {
      throw new Error("Khung giờ này đã được đặt trước đó.");
    }
    throw err;
  }

  const connection = await Connections.findOne({
    where: { id: connectionId },
    include: [
      {
        model: Mentors,
        as: "mentor",
        include: [{ model: User, as: "user" }],
      },
      {
        model: Students,
        as: "student",
        include: [{ model: User, as: "user" }],
      },
    ],
  });

  if (connection) {
    await createNotification(
      connection.mentor.user.id,
      `Sinh viên ${connection.student.user.fullname} đã đặt lịch tư vấn với bạn vào ${appointmentDateTime}`,
      "appointment",
      newAppointment.id,
      io
    );
  }

  return newAppointment;
};

const createMentorSession = async ({
  user,
  appointment_time,
  note,
  topic,
  location,
  participants,
  meetingLink,
  summary,
  issueStudent,
  io,
}) => {
  const mentor = await Mentors.findOne({
    where: { userId: user.id },
    include: [{ model: User, as: "user" }],
  });

  if (!mentor) {
    throw new Error("Mentor not found");
  }

  if (new Date(appointment_time) < new Date()) {
    throw new Error("Cannot create a mentoring session in the past");
  }

  if (!participants || participants.length === 0) {
    throw new Error("Please select at least one student to participate.");
  }

  const startDayjs = dayjs(appointment_time).tz("Asia/Ho_Chi_Minh");
  const mentorAppointmentDateTime = startDayjs.format("YYYY-MM-DD HH:mm:ss");
  const endDayjs = startDayjs.add(90, "minute");

  const dateOnly = startDayjs.format("YYYY-MM-DD");
  const startTimeFormatted = startDayjs.toDate();
  const endTimeFormatted = endDayjs.toDate();

  const conflictAppointment = await Appointments.findOne({
    where: {
      userId: user.id,
      appointment_time: mentorAppointmentDateTime,
      status: { [Op.in]: ["pending", "confirmed", "in_progress"] },
    },
  });

  if (conflictAppointment) {
    throw new Error("Bạn đã có buổi cố vấn khác trùng thời gian này.");
  }

  const conflictSchedule = await Schedules.findOne({
    where: {
      mentorId: mentor.id,
      isDeleted: false,
      status: { [Op.in]: ["booked", "unavailable"] },
      [Op.and]: [
        { start_time: { [Op.lt]: endTimeFormatted } },
        { end_time: { [Op.gt]: startTimeFormatted } },
      ],
    },
  });

  if (conflictSchedule) {
    throw new Error("Khung giờ này đã bị trùng với lịch trình bận/đã đặt.");
  }

  try {
    await Schedules.update(
      { isDeleted: true },
      {
        where: {
          mentorId: mentor.id,
          status: "available",
          isDeleted: false,

          [Op.and]: [
            { start_time: { [Op.lt]: endTimeFormatted } },
            { end_time: { [Op.gt]: startTimeFormatted } },
          ],
        },
      }
    );
  } catch (err) {
    console.error("Lỗi dọn dẹp schedule available:", err);
  }

  const newSchedule = await Schedules.create({
    mentorId: mentor.id,
    start_time: startTimeFormatted,
    end_time: endTimeFormatted,
    date: dateOnly,
    status: "booked",
    isDeleted: false,
  });

  const scheduleId = newSchedule.id;

  const method = meetingLink ? "offline" : "online";

  const newAppointment = await Appointments.create({
    type: "mentor_session",
    appointment_time: mentorAppointmentDateTime,
    note,
    location,
    topic,
    status: "pending",
    userId: user.id,
    summary,
    issueStudent,
    meetingLink: meetingLink || null,
    method,
    scheduleId: scheduleId,
  });

  const uniqueParticipants = [...new Set(participants)];

  for (const studentId of uniqueParticipants) {
    if (!studentId) continue;
    const student = await Students.findByPk(studentId, {
      include: [{ model: User, as: "user" }],
    });
    if (!student) continue;

    let connection = await Connections.findOne({
      where: { mentorId: mentor.id, studentId: student.id },
    });

    if (!connection) {
      connection = await Connections.create({
        mentorId: mentor.id,
        studentId,
      });
    }

    if (!newAppointment.connectionId) {
      newAppointment.connectionId = connection.id;
      await newAppointment.save();
    }
    const existingParticipant = await AppointmentParticipants.findOne({
      where: {
        appointmentId: newAppointment.id,
        studentId: studentId,
      },
    });
    if (!existingParticipant) {
      await AppointmentParticipants.create({
        appointmentId: newAppointment.id,
        studentId,
        status: "pending",
      });
    }

    if (student.user) {
      const formattedTime = new Date(appointment_time).toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour12: false,
      });

      await createNotification(
        student.user.id,
        `Bạn được cố vấn ${mentor.user.fullname} mời tham gia buổi cố vấn: "${topic}" vào ${formattedTime}`,
        "invite",
        newAppointment.id,
        io
      );
    }
  }

  return newAppointment;
};

//  Sinh viên yêu cầu hủy hoặc hủy lịch (Student Request)
const handleStudentCancellation = async (
  appointment,
  user,
  cancelReason,
  io
) => {
  if (appointment.userId !== user.id) {
    throw {
      status: 403,
      message: "Bạn không có quyền hủy lịch của sinh viên khác!",
    };
  }
  const now = new Date();
  if (new Date(appointment.appointment_time) < now) {
    throw {
      status: 400,
      message: "Không thể hủy lịch hẹn đã diễn ra trong quá khứ.",
    };
  }
  const studentName =
    appointment.connection?.student?.user?.fullname || "Sinh viên";
  const timeStr = new Date(appointment.appointment_time).toLocaleString(
    "vi-VN",
    { timeZone: "Asia/Ho_Chi_Minh", hour12: false }
  );

  let mentorUserId = appointment.connection?.mentor?.user?.id;
  if (!mentorUserId && appointment.connection?.mentor?.id) {
    const m = await Mentors.findByPk(appointment.connection.mentor.id, {
      include: [{ model: User, as: "user" }],
    });
    mentorUserId = m?.user?.id;
  }

  if (appointment.status === "confirmed") {
    if (!cancelReason)
      throw { status: 400, message: "Vui lòng nhập lý do yêu cầu hủy lịch." };

    appointment.cancelRequestReason = cancelReason;
    appointment.cancelRequestStatus = "requested";
    appointment.status = "cancel_pending";

    if (mentorUserId) {
      await createNotification(
        mentorUserId,
        `Sinh viên ${studentName} muốn hủy buổi tư vấn "${appointment.topic}" vào ${timeStr}. Lý do: "${cancelReason}". Vui lòng xác nhận.`,
        "appointment_cancel_request",
        appointment.id,
        io
      );
    }

    await createNotification(
      user.id,
      "Yêu cầu hủy lịch của bạn đang chờ xác nhận từ cố vấn.",
      "status_update",
      appointment.id,
      io
    );

    return "Yêu cầu hủy lịch đã được gửi, chờ cố vấn xác nhận.";
  }

  // Pending -> Cancel luôn
  const validStatuses = ["pending"];
  if (!validStatuses.includes(appointment.status)) {
    throw {
      status: 400,
      message:
        "Bạn chỉ có thể hủy các lịch hẹn đang chờ xác nhận hoặc đã được xác nhận.",
    };
  }

  if (!cancelReason)
    throw { status: 400, message: "Vui lòng nhập lý do hủy lịch." };

  appointment.status = "cancelled";
  appointment.cancelReason = cancelReason;
  const scheduleToFree = appointment.scheduleId;
  appointment.scheduleId = null;

  if (scheduleToFree) {
    const schedule = await Schedules.findByPk(scheduleToFree);
    if (schedule)
      await schedule.update({ status: "available", isDeleted: false });
  }

  if (mentorUserId) {
    await createNotification(
      mentorUserId,
      `Sinh viên ${studentName} đã hủy yêu cầu tư vấn về "${appointment.topic}" vào ${timeStr} với lý do: "${cancelReason}".`,
      "appointment",
      appointment.id,
      io
    );
  }

  return "Bạn đã hủy lịch hẹn thành công.";
};

// Mentor cập nhật trạng thái lịch hẹn với sinh viên (Student Request)

const handleMentorUpdateStudentRequest = async (
  appointment,
  mentor,
  status,
  cancelReason,
  meetingLink,
  io
) => {
  const studentUserId = appointment.connection?.student?.user?.id;
  const mentorName = appointment.connection?.mentor?.user?.fullname || "mentor";
  let msg = "";
  const now = new Date();

  if (appointment.cancelRequestStatus === "requested") {
    if (status === "cancel_approved") {
      appointment.status = "cancelled";
      appointment.cancelRequestStatus = "approved";
      const scheduleToFree = appointment.scheduleId;
      appointment.scheduleId = null;

      msg = `Cố vấn ${mentorName} đã chấp thuận yêu cầu hủy lịch.`;

      if (scheduleToFree) {
        const s = await Schedules.findByPk(scheduleToFree);
        if (s) await s.update({ status: "available" });
      }
    } else if (status === "cancel_rejected") {
      appointment.status = "confirmed";
      appointment.cancelRequestStatus = "rejected";
      msg = `Cố vấn ${mentorName} đã từ chối yêu cầu hủy lịch.`;

      if (appointment.scheduleId) {
        const s = await Schedules.findByPk(appointment.scheduleId);
        if (s) await s.update({ status: "booked" });
      }
    } else {
      throw { status: 400, message: "Trạng thái không hợp lệ" };
    }

    if (studentUserId) {
      const notiMsg =
        status === "cancel_approved"
          ? `Cố vấn đã chấp thuận yêu cầu hủy buổi tư vấn "${appointment.topic}".`
          : `Yêu cầu hủy buổi tư vấn "${appointment.topic}" của bạn đã bị từ chối.`;
      await createNotification(
        studentUserId,
        notiMsg,
        "appointment",
        appointment.id,
        io
      );
    }
    return msg;
  }

  if (status) {
    switch (status) {
      case "confirmed":
        if (
          appointment.method === "online" &&
          !meetingLink &&
          !appointment.meetingLink
        ) {
          throw {
            status: 400,
            message: "Vui lòng nhập link phòng họp cho buổi tư vấn online",
          };
        }
        if (appointment.status !== "confirmed") {
          appointment.status = "confirmed";
          appointment.meetingLink = meetingLink;
          msg = `Cố vấn ${mentorName} đã xác nhận lịch hẹn và hẹn gặp bạn ở ${appointment.meetingLink} `;

          if (appointment.scheduleId) {
            const s = await Schedules.findByPk(appointment.scheduleId);
            if (s) await s.update({ status: "booked" });
          }
        }
        break;

      case "rejected":
        if (!cancelReason)
          throw { status: 400, message: "Lý do từ chối là bắt buộc" };
        appointment.status = "rejected";
        appointment.cancelReason = cancelReason;
        const scheduleToFreeRejected = appointment.scheduleId;
        appointment.scheduleId = null;
        msg = `Cố vấn ${mentorName} đã từ chối lịch hẹn`;

        if (scheduleToFreeRejected) {
          const s = await Schedules.findByPk(scheduleToFreeRejected);
          if (s) await s.update({ status: "available" });
        }

        break;

      case "cancelled":
        if (!cancelReason)
          throw { status: 400, message: "Lý do hủy là bắt buộc" };

        appointment.status = "cancelled";
        appointment.cancelReason = cancelReason;
        const scheduleToFreeCancelled = appointment.scheduleId;
        appointment.scheduleId = null;
        msg = `Cố vấn ${mentorName} đã hủy lịch hẹn`;

        if (scheduleToFreeCancelled) {
          const s = await Schedules.findByPk(scheduleToFreeCancelled);
          if (s) await s.update({ status: "available" });
        }
        break;

      case "in_progress":
        if (appointment.status !== "confirmed")
          throw { status: 400, message: "Chỉ có thể bắt đầu khi đã xác nhận." };

        const diffMinutes =
          (now - new Date(appointment.appointment_time)) / (1000 * 60);
        if (diffMinutes < 0)
          throw {
            status: 400,
            message: `Chưa tới giờ hẹn (${Math.abs(
              Math.floor(diffMinutes)
            )} phút nữa mới bắt đầu).`,
          };
        if (diffMinutes > 1)
          throw {
            status: 400,
            message: "Buổi tư vấn đã qua hơn 1 phút, không thể bắt đầu nữa.",
          };

        appointment.status = "in_progress";
        msg = `Buổi tư vấn "${appointment.topic}" đang diễn ra.`;
        break;

      case "missed":
        if (!["confirmed", "in_progress"].includes(appointment.status))
          throw {
            status: 400,
            message: "Chỉ đánh dấu lỡ hẹn khi đã xác nhận hoặc đang diễn ra.",
          };
        appointment.status = "missed";

        msg = `Buổi tư vấn "${appointment.topic}" bị lỡ hẹn.`;
        break;

      case "completed":
        if (appointment.status === "completed") break;
        if (!appointment.mentorJoined)
          throw {
            status: 400,
            message: "Bạn chưa bấm tham gia, không thể hoàn tất.",
          };

        if (!["in_progress", "confirmed"].includes(appointment.status)) {
          throw {
            status: 400,
            message: "Chỉ có thể hoàn tất lịch đang diễn ra hoặc đã xác nhận.",
          };
        }
        await adjustScheduleOnEarlyCompletion(appointment);
        appointment.status = "completed";
        msg = `Lịch hẹn đã hoàn tất`;

        break;

      default:
        throw { status: 400, message: "Trạng thái không hợp lệ" };
    }
  }

  if (studentUserId) {
    await createNotification(
      studentUserId,
      msg,
      "appointment",
      appointment.id,
      io
    );
  }
  return msg;
};

// Mentor cập nhật buổi cố vấn do mình tạo (Mentor Session)

const handleMentorSessionUpdate = async (
  appointment,
  user,
  status,
  cancelReason,
  meetingLink,
  io
) => {
  if (user.role === "mentor" && appointment.userId !== user.id) {
    throw {
      status: 403,
      message: "Bạn không có quyền chỉnh sửa buổi cố vấn này",
    };
  }

  let msg = "";
  const now = new Date();

  if (status) {
    switch (status) {
      case "confirmed":
        if (appointment.status === "pending") {
          if (
            appointment.method === "online" &&
            !appointment.meetingLink &&
            !meetingLink
          ) {
            throw {
              status: 400,
              message: "Vui lòng nhập link phòng họp  để xác nhận.",
            };
          }

          appointment.status = "confirmed";

          if (meetingLink) {
            appointment.meetingLink = meetingLink;
          }

          msg = `Buổi cố vấn đã được xác nhận thành công`;
        }
        break;

      case "cancelled":
        if (appointment.status !== "confirmed")
          throw {
            status: 400,
            message: "Chỉ có thể hủy buổi cố vấn đã được xác nhận.",
          };
        if (!cancelReason)
          throw { status: 400, message: "Lý do hủy là bắt buộc" };

        appointment.status = "cancelled";
        appointment.cancelReason = cancelReason;
        msg = `Buổi cố vấn bị hủy`;
        if (appointment.scheduleId) {
          const s = await Schedules.findByPk(appointment.scheduleId);
          if (s) await s.update({ status: "available" });
        }
        break;

      case "completed":
        if (appointment.status !== "completed") {
          if (!["in_progress", "confirmed"].includes(appointment.status)) {
            throw {
              status: 400,
              message:
                "Chỉ có thể hoàn thành buổi cố vấn đã được xác nhận hoặc đang diễn ra.",
            };
          }
          if (appointment.method === "online" && user.role !== "admin") {
            if (!appointment.mentorJoined)
              throw {
                status: 400,
                message: "CVHT chưa bấm link, không thể hoàn tất online.",
              };
          }
          await adjustScheduleOnEarlyCompletion(appointment);
          appointment.status = "completed";
          msg = `Buổi cố vấn của cố vấn ${appointment.creator.fullname} đã hoàn tất`;
        } else {
          msg = "Cập nhật thông tin thành công";
        }
        break;

      case "missed":
        if (!["confirmed", "in_progress"].includes(appointment.status))
          throw {
            status: 400,
            message: "Chỉ đánh dấu lỡ hẹn khi đã xác nhận hoặc đang diễn ra.",
          };
        appointment.status = "missed";
        msg = `Buổi cố vấn "${appointment.topic}" bị lỡ hẹn.`;
        break;

      case "in_progress":
        if (appointment.status !== "confirmed")
          throw {
            status: 400,
            message: "Chỉ có thể bắt đầu buổi cố vấn đã được xác nhận.",
          };

        if (appointment.method === "online" && !appointment.meetingLink)
          throw { status: 400, message: "Chưa có link phòng họp." };
        if (new Date(appointment.appointment_time) > now)
          throw { status: 400, message: "Chưa đến giờ bắt đầu." };

        appointment.status = "in_progress";
        msg = `Buổi cố vấn "${appointment.topic}" đang diễn ra`;
        break;

      case "pending":
        if (appointment.status !== "pending") {
          appointment.status = "pending";
          msg = "Buổi cố vấn được đưa về trạng thái đang chờ";
        }
        break;
    }
  }

  const participants = await AppointmentParticipants.findAll({
    where: { appointmentId: appointment.id },
    include: [
      {
        model: Students,
        as: "student",
        include: [{ model: User, as: "user" }],
      },
    ],
  });

  const timeStr = new Date(appointment.appointment_time).toLocaleString(
    "vi-VN",
    { timeZone: "Asia/Ho_Chi_Minh", hour12: false }
  );
  let notifyMsg = "";

  if (status) {
    if (status === "confirmed") {
      const loc =
        appointment.method === "offline"
          ? ` tại ${appointment.location || "..."}`
          : "";
      notifyMsg = `Buổi cố vấn "${appointment.topic}" do cố vấn ${appointment.creator?.fullname} đã được xác nhận, diễn ra vào ${timeStr}${loc}.`;
    } else if (status === "cancelled") {
      notifyMsg = `Buổi cố vấn "${appointment.topic}" do cố vấn ${appointment.creator.fullname} đã bị hủy. Lý do: ${appointment.cancelReason}.`;
    } else if (status === "completed") {
      notifyMsg = `Buổi cố vấn "${appointment.topic}" đã hoàn tất.`;
    } else if (status === "in_progress") {
      const loc =
        appointment.method === "online"
          ? ` qua link: ${appointment.meetingLink || "..."}`
          : ".";
      notifyMsg = `Buổi cố vấn "${appointment.topic}" đang diễn ra. Hãy tham gia ngay ${loc}.`;
    }
  }

  if (notifyMsg) {
    for (const p of participants) {
      const uId = p.student?.user?.id;
      if (uId)
        await createNotification(
          uId,
          notifyMsg,
          "status_update",
          appointment.id,
          io
        );
    }
  }

  return msg || "Cập nhật thành công";
};

const updateAppointment = async (id, user, data, io) => {
  const {
    status,
    cancelReason,
    meetingLink,
    topic,
    location,
    note,
    method,
    summary,
    issueStudent,
  } = data;

  const appointment = await Appointments.findByPk(id, {
    include: [
      {
        model: Connections,
        as: "connection",
        include: [
          {
            model: Mentors,
            as: "mentor",
            include: [
              { model: User, as: "user", attributes: ["id", "fullname"] },
            ],
          },
          {
            model: Students,
            as: "student",
            include: [
              {
                model: User,
                as: "user",
                attributes: ["id", "fullname", "email", "phone"],
              },
            ],
          },
        ],
      },
      { model: User, as: "creator", attributes: ["id", "fullname"] },
    ],
  });

  if (!appointment) {
    throw { status: 404, message: "Appointment not found" };
  }
  if (status === "in_progress") {
    const isMentor =
      user.role === "mentor" ||
      (appointment.connection &&
        appointment.connection.mentor.userId === user.id);
    const isStudent =
      user.role === "student" ||
      (appointment.connection &&
        appointment.connection.student.userId === user.id);

    if (isMentor) {
      appointment.mentorJoined = true;
    } else if (isStudent) {
      appointment.studentJoined = true;
    }

    await appointment.save();

    // Nếu Mentor vừa vào mà Sinh viên chưa vào -> Báo cho Sinh viên
    if (isMentor && appointment.mentorJoined && !appointment.studentJoined) {
      const studentUserId = appointment.connection?.student?.user?.id;
      const mentorName =
        appointment.connection?.mentor?.user?.fullname || "Cố vấn";

      if (studentUserId) {
        await createNotification(
          studentUserId,
          `${mentorName} đã tham gia phòng họp. Bạn hãy tham gia ngay nhé!`,
          "status_update",
          appointment.id,
          io
        );
      }
    }

    // Nếu Sinh viên vừa vào mà Mentor chưa vào -> Báo cho Mentor
    if (isStudent && appointment.studentJoined && !appointment.mentorJoined) {
      const mentorUserId = appointment.connection?.mentor?.user?.id;
      const studentName =
        appointment.connection?.student?.user?.fullname || "Sinh viên";

      if (mentorUserId) {
        await createNotification(
          mentorUserId,
          `${studentName} đã tham gia phòng họp. Bạn hãy tham gia ngay nhé!`,
          "status_update",
          appointment.id,
          io
        );
      }
    }

    const canStart =
      (appointment.type === "mentor_session" && appointment.mentorJoined) ||
      (appointment.mentorJoined && appointment.studentJoined);

    if (canStart) {
      appointment.status = "in_progress";
      appointment.hasJoined = true;
      await appointment.save();

      return {
        success: true,
        data: appointment,
        message: "Buổi cố vấn đã bắt đầu.",
        statusChanged: true,
      };
    } else {
      return {
        success: true,
        data: appointment,
        message: "Đang chờ người còn lại tham gia...",
        statusChanged: false,
      };
    }
  }
  const mentor =
    appointment.connection?.mentor ||
    (await Mentors.findOne({ where: { userId: appointment.userId } }));

  if (["missed", "cancelled"].includes(appointment.status)) {
    throw {
      status: 400,
      message: "Không thể chỉnh sửa buổi hẹn đã hủy hoặc lỡ hẹn.",
    };
  }

  if (appointment.status === "completed") {
    const isUpdatingContent = summary || issueStudent;
    const isChangingStatus = status && status !== "completed";

    if (!isUpdatingContent || isChangingStatus) {
      throw {
        status: 400,
        message:
          "Buổi hẹn đã kết thúc, bạn chỉ có thể cập nhật nội dung tổng kết.",
      };
    }
  }

  if (
    user.role === "mentor" ||
    user.role === "admin" ||
    (appointment.type === "mentor_session" && appointment.userId === user.id)
  ) {
    const isOffline = method === "offline" || appointment.method === "offline";

    const missingLocation = !location && !appointment.location;

    if (
      isOffline &&
      missingLocation &&
      !["cancelled", "rejected", "missed"].includes(status)
    ) {
      throw {
        status: 400,
        message: "Lịch hẹn offline yêu cầu phải có địa điểm cụ thể.",
      };
    }

    if (topic) appointment.topic = topic;
    if (summary) appointment.summary = summary;
    if (issueStudent) appointment.issueStudent = issueStudent;

    if (location) appointment.location = location;
    if (note) appointment.note = note;
    if (method) appointment.method = method;
    if (meetingLink) appointment.meetingLink = meetingLink;
  }

  if (appointment.type === "student_request") {
    if (user.role === "student") {
      //  Sinh viên xử lý
      resultMessage = await handleStudentCancellation(
        appointment,
        user,
        cancelReason,
        io
      );
    } else if (user.role === "mentor") {
      //  Mentor xử lý (Student Request)

      resultMessage = await handleMentorUpdateStudentRequest(
        appointment,
        appointment.connection.mentor,
        status,
        cancelReason,
        meetingLink,
        io
      );
    }
  } else if (appointment.type === "mentor_session") {
    //  Mentor Session
    resultMessage = await handleMentorSessionUpdate(
      appointment,
      user,
      status,
      cancelReason,
      meetingLink,
      io
    );
  }

  await appointment.save();
  if (mentor) await mentor.save();

  return { success: true, data: appointment, message: resultMessage };
};
const rescheduleAppointment = async (id, user, body, io) => {
  const { newTime, reason, newScheduleId } = body;

  if (!newTime) throw { status: 400, message: "Vui lòng chọn thời gian mới." };

  const newDate = dayjs.tz(newTime, "Asia/Ho_Chi_Minh");

  if (newDate.isBefore(dayjs())) {
    throw { status: 400, message: "Thời gian mới không được ở trong quá khứ." };
  }

  const appointment = await Appointments.findByPk(id, {
    include: [
      {
        model: Connections,
        as: "connection",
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
      {
        model: AppointmentParticipants,
        as: "participants",
        include: [
          {
            model: Students,
            as: "student",
            include: [{ model: User, as: "user" }],
          },
        ],
      },
    ],
  });

  if (!appointment) throw { status: 404, message: "Không tìm thấy lịch hẹn." };

  if (user.role === "student" && appointment.userId !== user.id) {
    throw { status: 403, message: "Bạn không có quyền dời lịch này." };
  }
  if (user.role === "mentor") {
    const isCreator = appointment.userId === user.id;
    const isMyStudent = appointment.connection?.mentor?.userId === user.id;
    if (!isCreator && !isMyStudent) {
      throw { status: 403, message: "Bạn không có quyền dời lịch này." };
    }
  }

  if (!["pending", "confirmed"].includes(appointment.status)) {
    throw {
      status: 400,
      message: "Chỉ có thể dời lịch khi đang chờ hoặc đã xác nhận.",
    };
  }

  const oldTimeFormatted = dayjs(appointment.appointment_time)
    .tz("Asia/Ho_Chi_Minh")
    .format("HH:mm DD/MM/YYYY");
  const newTimeFormatted = newDate.format("HH:mm DD/MM/YYYY");

  const newTimeSQL = newDate.toDate();
  const newEndTimeSQL = newDate.add(90, "minute").toDate();
  const dateOnlySQL = newDate.format("YYYY-MM-DD");

  const targetMentorId =
    appointment.connection?.mentorId || appointment.connection?.mentor?.id;

  if (!targetMentorId)
    throw { status: 500, message: "Không xác định được Mentor." };

  const conflict = await Appointments.findOne({
    include: [
      {
        model: Connections,
        as: "connection",
        where: { mentorId: targetMentorId },
        required: true,
      },
    ],
    where: {
      status: { [Op.in]: ["pending", "confirmed", "in_progress"] },
      id: { [Op.ne]: id },

      appointment_time: {
        [Op.lt]: newEndTimeSQL,
        [Op.gt]: dayjs(newTimeSQL).subtract(90, "minute").toDate(),
      },
    },
  });

  if (conflict) {
    throw {
      status: 400,
      message: `Cố vấn đã có lịch bận vào khung giờ này (${dayjs(
        conflict.appointment_time
      ).format("HH:mm")} - ${dayjs(conflict.appointment_time)
        .add(90, "minute")
        .format("HH:mm")}).`,
    };
  }

  if (!newScheduleId) {
    const conflictSchedule = await Schedules.findOne({
      where: {
        mentorId: targetMentorId,
        isDeleted: false,
        status: { [Op.in]: ["booked", "unavailable"] },
        id: { [Op.ne]: appointment.scheduleId },
        [Op.and]: [
          { start_time: { [Op.lt]: newEndTimeSQL } },
          { end_time: { [Op.gt]: newTimeSQL } },
        ],
      },
    });

    if (conflictSchedule) {
      throw {
        status: 400,
        message: "Khung giờ này của cố vấn không khả dụng.",
      };
    }
  }
  if (appointment.scheduleId) {
    const oldSchedule = await Schedules.findByPk(appointment.scheduleId);
    if (oldSchedule) {
      await oldSchedule.update({ isDeleted: true });
    }
  }

  let finalScheduleId = null;

  if (newScheduleId) {
    const newSchedule = await Schedules.findByPk(newScheduleId);
    if (!newSchedule || newSchedule.status !== "available") {
      throw { status: 400, message: "Khung giờ này không còn trống." };
    }
    await newSchedule.update({ status: "booked" });
    finalScheduleId = newScheduleId;
  } else {
    try {
      await Schedules.update(
        { isDeleted: true },
        {
          where: {
            mentorId: targetMentorId,
            status: "available",
            isDeleted: false,
            [Op.and]: [
              { start_time: { [Op.lt]: newEndTimeSQL } },
              { end_time: { [Op.gt]: newTimeSQL } },
            ],
          },
        }
      );
    } catch (err) {
      console.error("Lỗi dọn dẹp schedule trùng:", err.message);
    }

    try {
      const createdSchedule = await Schedules.create({
        mentorId: targetMentorId,
        start_time: newTimeSQL,
        end_time: newEndTimeSQL,
        date: dateOnlySQL,
        status: "booked",
        isDeleted: false,
      });
      finalScheduleId = createdSchedule.id;
    } catch (createError) {
      console.error("LỖI TẠO SCHEDULE:", createError);
      throw { status: 500, message: "Lỗi hệ thống khi tạo lịch mới." };
    }
  }

  let newStatus = appointment.status;
  let notiMsg = "";
  let targetUserIds = [];

  if (appointment.type === "student_request") {
    if (user.role === "student") {
      newStatus = "pending";
      notiMsg = `Sinh viên ${user.fullname} muốn dời lịch hẹn "${
        appointment.topic
      }" sang ${newTimeFormatted}. Lý do: ${reason || "Thay đổi kế hoạch"}`;
      if (appointment.connection?.mentor?.user?.id)
        targetUserIds.push(appointment.connection.mentor.user.id);
    } else if (user.role === "mentor") {
      newStatus = appointment.status;
      notiMsg = `Cố vấn ${user.fullname} đã dời lịch hẹn "${appointment.topic}" sang ${newTimeFormatted}.`;
      if (appointment.connection?.student?.user?.id)
        targetUserIds.push(appointment.connection.student.user.id);
    }
  } else if (appointment.type === "mentor_session") {
    newStatus = "confirmed";
    notiMsg = `Buổi cố vấn "${appointment.topic}" đã được dời sang ${newTimeFormatted}.`;
    if (appointment.participants) {
      appointment.participants.forEach((p) => {
        if (p.student?.user?.id) targetUserIds.push(p.student.user.id);
      });
    }
  }

  await appointment.update({
    appointment_time: newTimeSQL,
    scheduleId: finalScheduleId,
    status: newStatus,
    rescheduleReason: reason || appointment.rescheduleReason,
    rescheduleCount: (appointment.rescheduleCount || 0) + 1,
  });

  for (const uid of targetUserIds) {
    await createNotification(uid, notiMsg, "status_update", appointment.id, io);
  }

  await appointment.reload();

  return {
    data: appointment,
    newTimeFormatted,
    message: "Dời lịch hẹn thành công.",
  };
};

const getDashboardStatistics = async () => {
  const startOfMonth = dayjs().startOf("month").toDate();
  const endOfMonth = dayjs().endOf("month").toDate();

  const getStatsByType = async (type) => {
    const stats = await Appointments.findAll({
      where: { type },
      attributes: [
        "status",
        [sequelize.fn("COUNT", sequelize.col("status")), "count"],
      ],
      group: ["status"],
      raw: true,
    });

    const result = {
      pending: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0,
      rejected: 0,
      in_progress: 0,
      missed: 0,
      cancel_pending: 0,
    };

    for (const item of stats) {
      if (result.hasOwnProperty(item.status)) {
        result[item.status] = parseInt(item.count);
      }
    }
    return result;
  };

  const studentStats = await getStatsByType("student_request");
  const mentorStats = await getStatsByType("mentor_session");

  const totalMonth = await Appointments.count({
    where: {
      appointment_time: { [Op.between]: [startOfMonth, endOfMonth] },
    },
  });

  const canceledMonth = await Appointments.count({
    where: {
      status: { [Op.in]: ["cancelled", "cancel_pending"] },
      appointment_time: { [Op.between]: [startOfMonth, endOfMonth] },
    },
  });

  const cancelRate =
    totalMonth > 0 ? ((canceledMonth / totalMonth) * 100).toFixed(1) : 0;

  return {
    studentRequest: studentStats,
    mentorSession: mentorStats,
    cancellationRate: cancelRate,
    totalMonth,
    canceledMonth,
  };
};
const adjustScheduleOnEarlyCompletion = async (appointment) => {
  if (!appointment.scheduleId) return;

  const now = dayjs().tz("Asia/Ho_Chi_Minh");
  const schedule = await Schedules.findByPk(appointment.scheduleId);

  if (schedule) {
    const originalEndTime = dayjs(schedule.end_time);

    if (originalEndTime.diff(now, "minute") > 1) {
      const newEndTimeForCurrentSlot = now.toDate();

      await schedule.update({ end_time: newEndTimeForCurrentSlot });

      await Schedules.create({
        mentorId: schedule.mentorId,
        date: schedule.date,
        start_time: newEndTimeForCurrentSlot,
        end_time: originalEndTime.toDate(),
        status: "available",
        isDeleted: false,
      });

      console.log(
        `Đã giải phóng khung giờ trống mới từ ${dayjs(now).format(
          "HH:mm"
        )} đến ${originalEndTime.format("HH:mm")}`
      );
    }
  }
};
module.exports = {
  createStudentAppointment,
  createMentorSession,
  updateAppointment,
  rescheduleAppointment,

  getDashboardStatistics,
};
