"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Feedbacks extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
  
      Feedbacks.belongsTo(models.Mentors, {
        foreignKey: "mentorId",
        as: "mentor",
      });

      Feedbacks.belongsTo(models.Appointments, {
        foreignKey: "appointmentId",
        as: "appointment",
      });
      Feedbacks.belongsTo(models.AppointmentParticipants, {
        foreignKey: "participantId",
        as: "participant",
      });
    }
  }
  Feedbacks.init(
    {
      mentorId: {
        type: DataTypes.INTEGER,
      },
      appointmentId: {
        type: DataTypes.INTEGER,
      },
      participantId: {
        type: DataTypes.INTEGER,
      },
      type: {
        type: DataTypes.ENUM("mentor_to_student", "student_to_mentor"),
        defaultValue: "mentor_to_student",
      },
      evaluation: {
        type: DataTypes.STRING(20), 
      },
      note: {
        type: DataTypes.TEXT, 
      },
      rating: {
        type: DataTypes.INTEGER, 
      },
    },
    {
      sequelize,
      modelName: "Feedbacks",
      timestamps: true,
    }
  );
  return Feedbacks;
};
