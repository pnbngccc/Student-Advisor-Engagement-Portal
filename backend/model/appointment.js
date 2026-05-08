"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Appointments extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      Appointments.belongsTo(models.Connections, {
        foreignKey: "connectionId",
        as: "connection",
      });
      Appointments.belongsTo(models.User, {
        foreignKey: "userId",
        as: "creator",
      });
      Appointments.hasMany(models.AppointmentParticipants, {
        foreignKey: "appointmentId",
        as: "participants",
      });
      Appointments.hasMany(models.Notifications, {
        foreignKey: "appointmentId",
        as: "notifications",
      });
      Appointments.hasMany(models.Feedbacks, {
        foreignKey: "appointmentId",
        as: "feedbacks",
      });
      Appointments.belongsTo(models.Schedules, {
        foreignKey: "scheduleId",
        as: "schedule",
      });
    }
  }
  Appointments.init(
    {
      appointment_time: DataTypes.DATE,
      cancelReason: DataTypes.STRING,
      rescheduleReason: DataTypes.STRING,
      rescheduleCount: DataTypes.INTEGER,
      location: DataTypes.STRING,
      connectionId: DataTypes.INTEGER,
      note: DataTypes.TEXT,
      summary: DataTypes.TEXT,
      issueStudent: DataTypes.STRING,
      topic: DataTypes.STRING(100),
      scheduleId: DataTypes.INTEGER,
      status: {
        type: DataTypes.ENUM(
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
        type: DataTypes.ENUM("online", "offline"),
        defaultValue: "online",
      },
      meetingLink: {
        type: DataTypes.STRING,
      },
      cancelRequestStatus: {
        type: DataTypes.ENUM("none", "requested", "approved", "rejected"),
        defaultValue: "none",
      },
      cancelRequestReason: {
        type: DataTypes.TEXT,
      },
      type: {
        type: DataTypes.ENUM("student_request", "mentor_session"),
        defaultValue: "student_request",
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      reminderSent: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      studentJoined: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      mentorJoined: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
    },
    {
      sequelize,
      modelName: "Appointments",
    }
  );
  return Appointments;
};
