"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class AppointmentParticipants extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      AppointmentParticipants.belongsTo(models.Appointments, {
        foreignKey: "appointmentId",
        as: "appointment",
      });
      AppointmentParticipants.belongsTo(models.Students, {
        foreignKey: "studentId",
        as: "student",
      });
      AppointmentParticipants.hasOne(models.Feedbacks, {
        foreignKey: "participantId",
        as: "feedback",
      });
    }
  }
  AppointmentParticipants.init(
    {
      appointmentId: DataTypes.INTEGER,
      studentId: DataTypes.STRING(10),
      status: DataTypes.ENUM("pending", "confirmed", "rejected", "completed"),
    },
    {
      sequelize,
      modelName: "AppointmentParticipants",
    }
  );
  return AppointmentParticipants;
};
