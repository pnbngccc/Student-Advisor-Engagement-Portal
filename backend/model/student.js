"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Students extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      Students.belongsTo(models.User, {
        foreignKey: "userId",
        as: "user",
      });

      Students.hasMany(models.Connections, {
        foreignKey: "studentId",
        as: "connections",
      });
      Students.belongsTo(models.Mentors, {
        foreignKey: "mainMentorId",
        as: "mainMentor",
      });
    }
  }
  Students.init(
    {
      major: DataTypes.STRING(100),
      topic: DataTypes.STRING(255),
      goal: DataTypes.STRING(255),
      mentor_note: DataTypes.TEXT,
      userId: DataTypes.INTEGER,
      mainMentorId: DataTypes.INTEGER,
      gpa: {
        type: DataTypes.FLOAT,
        defaultValue: 0.0,
      },
      credits_completed: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
      credits_total: {
        type: DataTypes.INTEGER,
        defaultValue: 155,
      },
     
      isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
    },
    {
      sequelize,
      modelName: "Students",
    }
  );
  return Students;
};
