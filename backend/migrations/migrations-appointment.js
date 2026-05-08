"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Appointments", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      appointment_time: {
        type: Sequelize.DATE,
      },
      location: {
        type: Sequelize.STRING,
      },
      connectionId: {
        type: Sequelize.INTEGER,
      },
      cancelReason: {
        type: Sequelize.STRING,
      },
      rescheduleReason: {
        type: Sequelize.STRING,
      },
      rescheduleCount: {
        type: Sequelize.INTEGER,
      },
      meetingLink: {
        type: Sequelize.STRING,
      },
      note: {
        type: Sequelize.TEXT,
      },
      summary: {
        type: Sequelize.TEXT,
      },
      issueStudent: {
        type: Sequelize.STRING,
      },
      topic: {
        type: Sequelize.STRING(100),
      },
      type: {
        type: Sequelize.ENUM("student_request", "mentor_session"),
        allowNull: false,
        defaultValue: "student_request",
      },
      scheduleId: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM(
          "pending",
          "confirmed",
          "cancelled",
          "rejected",
          "completed",
          "cancel_pending",
          "in_progress",
          "missed"
        ),
        defaultValue: "pending",
      },

      method: {
        type: Sequelize.ENUM("online", "offline"),
        defaultValue: "online",
      },
      cancelRequestStatus: {
        type: Sequelize.ENUM("none", "requested", "approved", "rejected"),
        defaultValue: "none",
      },
      cancelRequestReason: {
        type: Sequelize.TEXT,
      },
      reminderSent: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },

      studentJoined: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      mentorJoined: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });
    await queryInterface.addIndex("Appointments", {
      name: "unique_student_request_schedule_2",
      unique: true,
      fields: ["scheduleId", "type"],
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex(
      "Appointments",
      "unique_student_request_schedule_2"
    );
    await queryInterface.dropTable("Appointments");
  },
};
