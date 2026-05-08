const { Schedules, Mentors, Appointments, User } = require("../model");
const { Op, Sequelize } = require("sequelize");
const { logAction } = require("../service/auditlog");
const dayjs = require("dayjs");
const utc = require("dayjs/plugin/utc");
const timezone = require("dayjs/plugin/timezone");
dayjs.extend(utc);
dayjs.extend(timezone);

const getListSchedules = async (req, res) => {
  try {
    const schedules = await Schedules.findAll({
      where: { isDeleted: false },
      order: [
        ["date", "ASC"],
        ["start_time", "ASC"],
      ],
    });

    res.status(200).json({
      success: true,
      data: schedules,
    });
  } catch (error) {
    console.error("Error fetching schedules:", error);
    res.status(500).json({
      success: false,
      message: "Không thể tải danh sách lịch.",
      error: error.message,
    });
  }
};

// Lấy tất cả lịch của 1 mentor theo mentorId
const getSchedulesByMentorId = async (req, res) => {
  try {
    const { id } = req.params;

    const schedules = await Schedules.findAll({
      where: { mentorId: id, isDeleted: false },
      order: [
        ["date", "ASC"],
        ["start_time", "ASC"],
      ],
    });

    res.status(200).json({ success: true, data: schedules });
  } catch (error) {
    console.error("Error fetching schedules:", error);
    res.status(500).json({
      success: false,
      message: "Không thể tải lịch của mentor.",
      error: error.message,
    });
  }
};

const addSchedule = async (req, res) => {
  try {
    const userId = req.user?.id;
    let { date, start_time, end_time } = req.body;

    if (!date || !start_time) {
      return res
        .status(400)
        .json({ success: false, message: "Thiếu thông tin." });
    }

    const startTimeDate = dayjs(start_time).toDate();

    const finalEndTime = end_time
      ? dayjs(end_time).toDate()
      : dayjs(startTimeDate).add(90, "minute").toDate();

    if (startTimeDate >= finalEndTime) {
      return res.status(400).json({
        success: false,
        message: "Giờ bắt đầu phải nhỏ hơn giờ kết thúc.",
      });
    }

    const mentor = await Mentors.findOne({
      where: { userId, isDeleted: false },
    });
    if (!mentor) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy mentor." });
    }

    // Kiểm tra trùng lịch cho TOÀN BỘ khoảng thời gian định tạo
    const conflict = await Schedules.findOne({
      where: {
        mentorId: mentor.id,
        isDeleted: false,
        [Op.and]: [
          { start_time: { [Op.lt]: finalEndTime } },
          { end_time: { [Op.gt]: startTimeDate } },
        ],
      },
    });

    if (conflict) {
      return res.status(400).json({
        success: false,
        message: `Lịch bị trùng với khung giờ đã có (${dayjs(
          conflict.start_time
        ).format("HH:mm")} - ${dayjs(conflict.end_time).format("HH:mm")}).`,
      });
    }

    const slotDurationMs = 90 * 60 * 1000;
    let current = new Date(startTimeDate);
    const slots = [];

    // VÒNG LẶP CHIA SLOT
    while (current.getTime() + slotDurationMs <= finalEndTime.getTime()) {
      const slotEnd = new Date(current.getTime() + slotDurationMs);

      slots.push({
        mentorId: mentor.id,
        date: date,
        start_time: new Date(current),
        end_time: slotEnd,
        status: "available",
        isDeleted: false,
      });

      current = slotEnd; 
    }

    if (slots.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Khoảng thời gian bạn chọn không đủ tạo ít nhất 1 ca 90 phút.",
      });
    }

    const createdSlots = await Schedules.bulkCreate(slots);

    await logAction(
      req,
      "Thêm lịch",
      `Cố vấn ${req.user.fullname} thêm ${slots.length} ca (mỗi ca 90p) vào ngày ${date}`
    );

    res.status(201).json({
      success: true,
      message: `Thêm thành công ${slots.length} slot.`,
      data: createdSlots,
    });
  } catch (error) {
    console.error("Error addSchedule:", error);
    res.status(500).json({ success: false, message: "Lỗi server." });
  }
};
const updateSchedule = async (req, res) => {
  try {
    const scheduleId = req.params.id;
    const { date, start_time, end_time } = req.body;

    const schedule = await Schedules.findByPk(scheduleId);
    if (!schedule || schedule.isDeleted) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy lịch." });
    }
    if (schedule.status === "booked" || schedule.status === "unavailable") {
      return res.status(400).json({
        success: false,
        message: "Lịch đã được đặt hoặc không khả dụng, không thể chỉnh sửa.",
      });
    }
    const startTimeDate = dayjs(start_time).toDate();
    const endTimeDate = dayjs(end_time).toDate();

    if (startTimeDate >= endTimeDate)
      return res
        .status(400)
        .json({ success: false, message: "Thời gian không hợp lệ." });

    const conflict = await Schedules.findOne({
      where: {
        mentorId: schedule.mentorId,
        isDeleted: false,
        id: { [Op.ne]: scheduleId },
        [Op.and]: [
          { start_time: { [Op.lt]: endTimeDate } },
          { end_time: { [Op.gt]: startTimeDate } },
        ],
      },
    });

    if (conflict) {
      return res.status(400).json({
        success: false,
        message: "Cập nhật thất bại: Khung giờ mới bị trùng.",
      });
    }

    const slotDuration = 90;
    const slotDurationMs = slotDuration * 60 * 1000;

    if (endTimeDate.getTime() - startTimeDate.getTime() < slotDurationMs) {
      return res.status(400).json({
        success: false,
        message: `Khoảng thời gian quá ngắn để tạo slot ${slotDuration} phút.`,
      });
    }

    let current = new Date(startTimeDate);
    const slots = [];

    while (current < endTimeDate) {
      const slotEnd = new Date(current.getTime() + slotDurationMs);
      if (slotEnd > endTimeDate) break;

      slots.push({
        mentorId: schedule.mentorId,
        date: date,
        start_time: current,
        end_time: slotEnd,
        status: "available",
        isDeleted: false,
      });

      current = slotEnd;
    }

    if (slots.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Không thể chia nhỏ khung giờ này thành các slot hợp lệ.",
      });
    }

    await schedule.update({ isDeleted: true });

    const createdSlots = await Schedules.bulkCreate(slots);

    await logAction(
      req,
      "Cập nhật lịch",
      `Đã cập nhật lại lịch (Thay thế ID ${scheduleId} bằng ${createdSlots.length} slot mới).`
    );

    res.status(200).json({
      success: true,
      message: "Cập nhật thành công (đã chia nhỏ slot).",
      data: createdSlots,
    });
  } catch (error) {
    console.error("Error updateSchedule:", error);
    res
      .status(500)
      .json({ success: false, message: "Lỗi server.", error: error.message });
  }
};

const deleteSchedule = async (req, res) => {
  try {
    const scheduleId = req.params.id;
    const schedule = await Schedules.findByPk(scheduleId);

    if (!schedule || schedule.isDeleted) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy lịch cần xóa." });
    }
    if (schedule.status === "booked" || schedule.status === "unavailable") {
      return res.status(400).json({
        success: false,
        message: "Không thể xóa lịch đã đặt hoặc không khả dụng.",
      });
    }

    await schedule.update({ isDeleted: true });

    await logAction(
      req,
      "Xóa lịch cố vấn",
      `Lịch (ID: ${scheduleId}) đã bị đánh dấu xóa.`
    );
    res.status(200).json({
      success: true,
      message: "Đã đánh dấu xóa lịch thành công.",
    });
  } catch (error) {
    console.error("Error deleting schedule:", error);
    res.status(500).json({
      success: false,
      message: "Không thể xóa lịch.",
      error: error.message,
    });
  }
};

const getSchedulesWithStatusByMentorId = async (req, res) => {
  try {
    const { id } = req.params;

    const mentor = await Mentors.findOne({
      where: { userId: id, isDeleted: false },
    });

    if (!mentor) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy thông tin Mentor.",
      });
    }

    const schedules = await Schedules.findAll({
      where: {
        mentorId: mentor.id,
        isDeleted: false,
      },
      order: [
        ["date", "ASC"],
        ["start_time", "ASC"],
      ],
    });

    res.status(200).json({
      success: true,
      data: schedules,
    });
  } catch (error) {
    console.error("Error fetching schedules:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server.",
      error: error.message,
    });
  }
};
const findAvailableMentors = async (req, res) => {
  try {
    const { date, time } = req.query;

    if (!date || !time) {
      return res.status(400).json({
        success: false,
        message: "Thiếu ngày hoặc giờ",
      });
    }

    const searchString = `${date} ${time}`;
    const searchDateTime = dayjs.tz(searchString, "Asia/Ho_Chi_Minh").toDate();

    const schedules = await Schedules.findAll({
      where: {
        [Op.and]: [
          Sequelize.where(Sequelize.fn("DATE", Sequelize.col("date")), date),
        ],
        isDeleted: false,
        status: "available",

        start_time: { [Op.lte]: searchDateTime },
        end_time: { [Op.gt]: searchDateTime },
      },

      include: [
        {
          model: Mentors,
          as: "mentor",
          include: [
            {
              model: User,
              as: "user",
              attributes: ["fullname", "avatar"],
            },
          ],
        },
      ],

      raw: true,
      nest: true,
    });

    const uniqueMentors = schedules
      .map((sch) => ({
        id: sch.mentor.id,
        name: sch.mentor.user.fullname,
        avatar: sch.mentor.user.avatar,
      }))
      .filter(
        (mentor, index, arr) =>
          arr.findIndex((m) => m.id === mentor.id) === index
      );

    return res.status(200).json({
      success: true,
      count: uniqueMentors.length,
      data: uniqueMentors,
    });
  } catch (error) {
    console.error("Lỗi tìm kiếm:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getListSchedules,
  addSchedule,
  updateSchedule,
  deleteSchedule,
  getSchedulesByMentorId,

  findAvailableMentors,
  getSchedulesWithStatusByMentorId,
};
