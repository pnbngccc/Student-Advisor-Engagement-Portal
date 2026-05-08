"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class SubTopics extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      SubTopics.belongsTo(models.Topics, {
        foreignKey: "topicId",
        as: "topic",
      });
      SubTopics.belongsTo(models.User, {
        as: "creator",
        foreignKey: "createdBy",
      });
      SubTopics.hasMany(models.Posts, { foreignKey: "subTopicId", as: "post" });
    }
  }
  SubTopics.init(
    {
      title: {
        type: DataTypes.TEXT,
      },
      topicId: {
        type: DataTypes.INTEGER,
      },
      createdBy: {
        type: DataTypes.INTEGER,
      },
      status: {
        type: DataTypes.ENUM("pending", "approved", "rejected"),
        defaultValue: "pending",
      },
      isActive: {
        type: DataTypes.BOOLEAN,
      },
      isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      reasonHide: {
        type: DataTypes.STRING,
      },
    },
    {
      sequelize,
      modelName: "SubTopics",
      timestamps: true,
    }
  );
  return SubTopics;
};
