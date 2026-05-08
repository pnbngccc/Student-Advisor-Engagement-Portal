"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Schedules extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      Schedules.belongsTo(models.Mentors, {
        foreignKey: "mentorId",
        as: "mentor",
      });
      Schedules.hasMany(models.Appointments, {
        foreignKey: "scheduleId",
        as: "appointments",
      });
    }
  }
  Schedules.init(
    {
      date: DataTypes.DATE,
      start_time: DataTypes.DATE,
      end_time: DataTypes.DATE,
      status: {
        type: DataTypes.ENUM("available", "booked", "unavailable"),
        defaultValue: "available",
      },
      isDeleted: {
        type: DataTypes.BOOLEAN,
      },
      mentorId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: "Schedules",
    }
  );
  return Schedules;
};
