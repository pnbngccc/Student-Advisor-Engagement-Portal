"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Messages extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      Messages.belongsTo(models.Connections, {
        foreignKey: "connectionId",
        as: "connection",
      });
      Messages.belongsTo(models.User, {
        foreignKey: "senderId",
        as: "sender",
      });
      Messages.belongsTo(models.User, {
        foreignKey: "receiverId",
        as: "receiver",
      });
    }
  }
  Messages.init(
    {
      content: DataTypes.TEXT,
      receiverId: DataTypes.INTEGER,
      senderId: DataTypes.INTEGER,
      connectionId: DataTypes.INTEGER,
      is_read: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
    },
    {
      sequelize,
      modelName: "Messages",
    }
  );
  return Messages;
};
