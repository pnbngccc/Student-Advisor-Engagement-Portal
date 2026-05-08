"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Notifications extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      Notifications.belongsTo(models.User, {
        foreignKey: "userId",
        as: "user",
      });
      Notifications.belongsTo(models.Appointments, {
        foreignKey: "appointmentId",
        as: "appointment",
      });
    }
  }
  Notifications.init(
    {
      messages: DataTypes.STRING,
      userId: DataTypes.INTEGER,
      appointmentId: DataTypes.INTEGER,

      type: {
        type: DataTypes.ENUM(
          "connection",
          "appointment",
          "system",
          "invite",
          "status_update",
          "moderation",
          "chat",
          "approval"
        ),
        defaultValue: "system",
      },
      is_read: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
    },
    {
      sequelize,
      modelName: "Notifications",
    }
  );
  return Notifications;
};
