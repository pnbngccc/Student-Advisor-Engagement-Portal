"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      User.hasOne(models.Mentors, { foreignKey: "userId", as: "mentor" });
      User.hasOne(models.Students, { foreignKey: "userId", as: "student" });
      User.hasMany(models.Comments, { foreignKey: "userId", as: "comment" });
      User.hasMany(models.Appointments, {
        foreignKey: "userId",
        as: "appointment",
      });
      User.hasMany(models.Replies, { foreignKey: "userId", as: "replies" });
      User.hasMany(models.Posts, {
        foreignKey: "userId",
        as: "post",
      });
      User.hasMany(models.Notifications, {
        foreignKey: "userId",
        as: "notification",
      });
    }
  }
  User.init(
    {
      fullname: DataTypes.STRING(50),
      username: DataTypes.STRING,
      password: DataTypes.STRING,
      avatar: DataTypes.STRING,
      email: DataTypes.STRING,
      phone: DataTypes.STRING(10),
      role: DataTypes.STRING(20),
      is2FAEnabled: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      twoFASecret: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
    },
    {
      sequelize,
      modelName: "User",
    }
  );

  return User;
};
