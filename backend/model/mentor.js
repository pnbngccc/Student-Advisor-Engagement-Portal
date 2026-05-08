"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Mentors extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      Mentors.belongsTo(models.User, { foreignKey: "userId", as: "user" });

      Mentors.hasMany(models.Connections, {
        foreignKey: "mentorId",
        as: "connections",
      });
      Mentors.hasMany(models.Students, {
        foreignKey: "mainMentorId",
        as: "mainStudents",
      });
      Mentors.hasMany(models.Feedbacks, {
        foreignKey: "mentorId",
        as: "feedbacks",
      });
      Mentors.hasMany(models.Schedules, {
        foreignKey: "mentorId",
        as: "schedules",
      });
    }
  }
  Mentors.init(
    {
      position: DataTypes.STRING(50),
      degree: DataTypes.STRING,
     
      specialization: DataTypes.STRING(100),
      department: DataTypes.STRING(100),
      description: DataTypes.TEXT,
      topic: DataTypes.STRING(255),
      goal: DataTypes.STRING(255),
      experienceYears: DataTypes.INTEGER,
      isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      userId: DataTypes.INTEGER,
    },
    {
      sequelize,
      modelName: "Mentors",
    }
  );
  return Mentors;
};
