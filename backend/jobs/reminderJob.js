const cron = require("node-cron");
const {
  Appointments,
  Students,
  Mentors,
  Connections,
  AppointmentParticipants,
  User,
} = require("../model");
const { sendEmailService } = require("../service/EmailService");
const { Op } = require("sequelize");


const startReminderCron = () => {
  cron.schedule("* * * * *", async () => {
    try {
      console.log("Checking upcoming appointments for reminders...");

      const now = new Date();

      const appointments = await Appointments.findAll({
        where: {
          status: "confirmed",
          reminderSent: false,
        },
        include: [
          {
            model: Connections,
            as: "connection",
            include: [
              {
                model: Students,
                as: "student",
                include: [
                  {
                    model: User,
                    as: "user",
                    attributes: ["id", "fullname", "email"],
                  },
                ],
              },
              {
                model: Mentors,
                as: "mentor",
                include: [
                  {
                    model: User,
                    as: "user",
                    attributes: ["id", "fullname", "email"],
                  },
                ],
              },
            ],
          },
          {
            model: AppointmentParticipants,
            as: "participants",
            required: false,
            include: [
              {
                model: Students,
                as: "student",
                include: [
                  {
                    model: User,
                    as: "user",
                    attributes: ["id", "fullname", "email"],
                  },
                ],
              },
            ],
          },
        ],
      });

     
      await Promise.all(
        appointments.map(async (appt) => {
          try {
            const diff = (new Date(appt.appointment_time) - now) / (1000 * 60);

            if (diff <= 2 && diff > 0) {
              const mentor = appt.connection?.mentor?.user;
              if (!mentor) return;

              const emailPromises = [];

              // ---  STUDENT REQUEST ---
              if (appt.type === "student_request") {
                const student = appt.connection?.student?.user;
                if (student) {
                  emailPromises.push(
                    sendEmailService(
                      student.email,
                      student.fullname,
                      appt,
                      true
                    )
                  );
                  emailPromises.push(
                    sendEmailService(mentor.email, mentor.fullname, appt, false)
                  );
                }
              }

              // --- MENTOR SESSION ---
              else if (appt.type === "mentor_session") {
                const confirmedParticipants = (appt.participants || []).filter(
                  (p) => p.status === "confirmed"
                );

                if (confirmedParticipants.length > 0) {
                  confirmedParticipants.forEach((p) => {
                    const stu = p.student?.user;
                    if (stu) {
                      emailPromises.push(
                        sendEmailService(stu.email, stu.fullname, appt, true)
                      );
                    }
                  });

                  emailPromises.push(
                    sendEmailService(mentor.email, mentor.fullname, appt, false)
                  );
                }
              }

              if (emailPromises.length > 0) {
                console.log(
                  `Đang gửi ${emailPromises.length} email cho Appt ID ${appt.id}`
                );

                await Promise.allSettled(emailPromises);

                appt.reminderSent = true;
                await appt.save();
                console.log(`Đã gửi xong cho Appt ID ${appt.id}`);
              }
            }
          } catch (innerError) {
            console.error(`Lỗi xử lý appointment ${appt.id}:`, innerError);
          }
        })
      );
    } catch (error) {
      console.error("Lỗi Cron:", error);
    }
  });
};

const startMissedAppointmentCron = () => {
  cron.schedule("*/5 * * * * *", async () => {
    try {
      const now = new Date();
      console.log("Checking for missed appointments...");

      // ---  mentor_session ---
      const mentorAppointments = await Appointments.findAll({
        where: {
          status: ["confirmed", "in_progress"],
          method: "online",
          type: "mentor_session",
        },
        include: [
          {
            model: Connections,
            as: "connection",
            include: [
              {
                model: Students,
                as: "student",
                include: [
                  {
                    model: User,
                    as: "user",
                    attributes: ["id", "fullname", "email"],
                  },
                ],
              },
              {
                model: Mentors,
                as: "mentor",
                include: [
                  {
                    model: User,
                    as: "user",
                    attributes: ["id", "fullname", "email"],
                  },
                ],
              },
            ],
          },
          {
            model: AppointmentParticipants,
            as: "participants",
            required: false,
          },
        ],
      });

      for (const appt of mentorAppointments) {
        if (!appt.appointment_time) continue;

        const apptTime = new Date(appt.appointment_time);

        const diffSeconds = (now - apptTime) / 1000;
   
        if (diffSeconds < 60) {
          continue;
        }
        //NẾU KHÔNG CÓ STUDENT NÀO CONFIRM -> AUTO CANCEL
        const confirmedStudents = (appt.participants || []).filter(
          (p) => p.status === "confirmed"
        );

        if (confirmedStudents.length === 0) {
          appt.status = "cancelled";
          appt.cancelReason =
            "Buổi cố vấn của bạn đã đến giờ nhưng chưa có ai xác nhận!";

          await appt.save();
          console.log(
            `Mentor session ID ${appt.id} auto-cancelled (no student confirmed)`
          );

          const mentorUser = appt.connection?.mentor?.user;
          if (mentorUser) {
            try {
              await sendEmailService(
                mentorUser.email,
                mentorUser.fullname,
                appt,
                false
              );
              console.log(
                `Auto-cancel email sent to mentor ${mentorUser.email}`
              );
            } catch (err) {
              console.error(
                `Failed to send auto-cancel email to mentor: ${err.message}`
              );
            }
          }
          continue;
        }

        // Đã quá 1 phút mà cả Mentor và Student đều chưa tham gia
        if (diffSeconds >= 60 && !appt.mentorJoined && !appt.studentJoined) {
          appt.status = "missed";
          await appt.save();
          console.log(`Mentor session (Online) ID ${appt.id} marked as MISSED`);

          const mentorUser = appt.connection?.mentor?.user;
          const studentUser = appt.connection?.student?.user;

          // Gửi email cho mentor
          if (mentorUser) {
            try {
              await sendEmailService(
                mentorUser.email,
                mentorUser.fullname,
                appt
              );
              console.log(`Missed email sent to mentor ${mentorUser.email}`);
            } catch (err) {
              console.error(
                `Failed to send missed email to mentor: ${err.message}`
              );
            }
          }

          // Gửi email cho student
          if (studentUser) {
            try {
              await sendEmailService(
                studentUser.email,
                studentUser.fullname,
                appt
              );
              console.log(
                `Missed email sent to student ${studentUser.email}`
              );
            } catch (err) {
              console.error(
                `Failed to send missed email to student: ${err.message}`
              );
            }
          }
        }
      }
      // ---  Mentor session OFFLINE  ---
      console.log("FETCHING OFFLINE mentor_session...");

      const offlineMentorAppointments = await Appointments.findAll({
        where: {
          status: { [Op.in]: ["confirmed", "in_progress"] },
          method: "offline",
          type: "mentor_session",
        },
        include: [
          {
            model: Connections,
            as: "connection",
            include: [
              {
                model: Students,
                as: "student",
                include: [
                  {
                    model: User,
                    as: "user",
                    attributes: ["id", "fullname", "email"],
                  },
                ],
              },
              {
                model: Mentors,
                as: "mentor",
                include: [
                  {
                    model: User,
                    as: "user",
                    attributes: ["id", "fullname", "email"],
                  },
                ],
              },
            ],
          },
          {
            model: AppointmentParticipants,
            as: "participants",
            required: false,
            include: [
              {
                model: Students,
                as: "student",
                include: [
                  {
                    model: User,
                    as: "user",
                    attributes: ["id", "fullname", "email"],
                  },
                ],
              },
            ],
          },
        ],
      });

      console.log(
        `Offline mentor appointments found: ${offlineMentorAppointments.length}`
      );

      if (offlineMentorAppointments.length === 0) {
        console.log("Không có mentor_session offline để xử lý.");
      }

      for (const appt of offlineMentorAppointments) {
        console.log("\n-------------------------");
        console.log(`Checking appointment ID: ${appt.id}`);
        console.log("-------------------------");

        console.log("Appointment data:", {
          id: appt.id,
          method: appt.method,
          type: appt.type,
          status: appt.status,
          appointment_time: appt.appointment_time,
          mentorJoined: appt.mentorJoined,
          studentJoined: appt.studentJoined,
        });

        console.log(
          "Participants:",
          JSON.stringify(appt.participants, null, 2)
        );

        if (!appt.appointment_time) {
          console.log("appointment_time = null → SKIP");
          continue;
        }

        const apptTime = new Date(appt.appointment_time);
        const diffSeconds = (now - apptTime) / 1000;

        console.log(`Time diff: ${diffSeconds}s`);

        const confirmedStudents = (appt.participants || []).filter(
          (p) => p.status === "confirmed"
        );

        console.log(
          `Confirmed participants count: ${confirmedStudents.length}`,
          confirmedStudents
        );

        // CASE 1: No confirmed student -> Cancel
        if (confirmedStudents.length === 0) {
          if (now >= apptTime) {
            console.log("No confirmed students -> Set CANCELLED");

            appt.status = "cancelled";
            appt.cancelReason =
              "Buổi cố vấn của bạn đã đến giờ nhưng chưa có ai xác nhận!";
            await appt.save();

            // Gửi email ở đây
            const mentorUser = appt.connection?.mentor?.user;
            if (mentorUser) {
              try {
                await sendEmailService(
                  mentorUser.email,
                  mentorUser.fullname,
                  appt,
                  false
                );
                console.log(
                  `Auto-cancel email sent to mentor ${mentorUser.email}`
                );
              } catch (err) {
                console.error("Failed to send auto-cancel email:", err.message);
              }
            }
          } else {
            console.log(
              `Not yet appointment time -> SKIP CANCEL for ID ${appt.id}`
            );
          }

          continue;
        }

        // CASE 2: Missed(Có confirmed, nhưng không ai join)
        if (diffSeconds >= 60 && !appt.mentorJoined && !appt.studentJoined) {
          console.log("No one joined after 60s -> Set MISSED");

          appt.status = "missed";
          await appt.save();

          console.log(`MISSED offline mentor_session ID ${appt.id}`);

          const mentorUser = appt.connection?.mentor?.user;
          const studentUser = appt.connection?.student?.user;

          // Gửi email cho mentor
          if (mentorUser) {
            try {
              await sendEmailService(
                mentorUser.email,
                mentorUser.fullname,
                appt
              );
              console.log(`Email sent to mentor ${mentorUser.email}`);
            } catch (err) {
              console.error("Failed to send email to mentor:", err.message);
            }
          }

          // Gửi email cho student
          if (studentUser) {
            try {
              await sendEmailService(
                studentUser.email,
                studentUser.fullname,
                appt
              );
              console.log(`Email sent to student ${studentUser.email}`);
            } catch (err) {
              console.error("Failed to send email to student:", err.message);
            }
          }

          continue;
        }
      }

      //------- student_request ---
      const studentAppointments = await Appointments.findAll({
        where: {
          status: ["pending", "confirmed"],
          type: "student_request",
        },
        include: [
          {
            model: Connections,
            as: "connection",
            include: [
              {
                model: Students,
                as: "student",
                include: [
                  {
                    model: User,
                    as: "user",
                    attributes: ["id", "fullname", "email"],
                  },
                ],
              },
              {
                model: Mentors,
                as: "mentor",
                include: [
                  {
                    model: User,
                    as: "user",
                    attributes: ["id", "fullname", "email"],
                  },
                ],
              },
            ],
          },
        ],
      });

      for (const appt of studentAppointments) {
        if (!appt.appointment_time) continue;

        const apptTime = new Date(appt.appointment_time);
        const diffSeconds = (now - apptTime) / 1000;
        //Nếu ĐẾN GIỜ HẸN rồi mà mentor vẫn chưa confirm -> MISSED
        if (appt.status === "pending" && apptTime < now) {
          appt.status = "missed";
          await appt.save();
          console.log(`Pending student_request ID ${appt.id} marked as MISSED`);
          const studentUser = appt.connection?.student?.user;
          const mentorUser = appt.connection?.mentor?.user;

          try {
            if (studentUser?.email) {
              await sendEmailService(
                studentUser.email,
                studentUser.fullname,
                appt
              );
              console.log(`Email sent to student ${studentUser.email}`);
            }
            if (mentorUser?.email) {
              await sendEmailService(
                mentorUser.email,
                mentorUser.fullname,
                appt
              );
              console.log(`Email sent to mentor ${mentorUser.email}`);
            }
          } catch (err) {
            console.error("Failed to send pending->missed mail:", err.message);
          }

          continue;
        }
        //  Missed(Có confirmed, nhưng không ai join)

        if (diffSeconds >= 60 && !appt.mentorJoined && !appt.studentJoined) {
          appt.status = "missed";
          await appt.save();
          console.log(
            `Confirmed student_request ID ${appt.id} marked as MISSED (not joined within 60s)`
          );
          const studentUser = appt.connection?.student?.user;
          const mentorUser = appt.connection?.mentor?.user;

          try {
            if (studentUser) {
              await sendEmailService(
                studentUser.email,
                studentUser.fullname,
                appt
              );
              console.log(`Email sent to student ${studentUser.email}`);
            }
            if (mentorUser) {
              await sendEmailService(
                mentorUser.email,
                mentorUser.fullname,
                appt
              );
              console.log(`Email sent to mentor ${mentorUser.email}`);
            }
          } catch (err) {
            console.error("Failed to send missed email:", err.message);
          }
        }
      }
    } catch (error) {
      console.error("Error in missed appointment cron:", error);
    }
  });
};

module.exports = {
  startReminderCron,
  startMissedAppointmentCron,
};
