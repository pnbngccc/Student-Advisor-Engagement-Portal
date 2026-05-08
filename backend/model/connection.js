"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Connections extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      Connections.belongsTo(models.Mentors, {
        foreignKey: "mentorId",
        as: "mentor",
      });
      Connections.belongsTo(models.Students, {
        foreignKey: "studentId",
        as: "student",
      });
      Connections.hasMany(models.Appointments, {
        foreignKey: "connectionId",
        as: "appointments",
      });
    }
  }
  Connections.init(
    {
      mentorId: DataTypes.INTEGER,
      studentId: DataTypes.STRING(10),
      status: {
        type: DataTypes.ENUM("pending", "accepted", "rejected", "cancelled"),
        defaultValue: "pending",
      },
    },

    {
      sequelize,
      modelName: "Connections",
      indexes: [
        {
          unique: true,
          fields: ["mentorId", "studentId"],
        },
      ],
    }
  );
  return Connections;
};
