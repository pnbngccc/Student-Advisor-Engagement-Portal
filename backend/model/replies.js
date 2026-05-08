"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Replies extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      Replies.belongsTo(models.Comments, {
        as: "comment",
        foreignKey: "commentId",
      });

      Replies.belongsTo(models.User, { as: "user", foreignKey: "userId" });
    }
  }
  Replies.init(
    {
      commentId: DataTypes.INTEGER,
      content: DataTypes.STRING,
      userId: DataTypes.INTEGER,
      isDeleted: DataTypes.BOOLEAN,
      deletedBy: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: "Replies",
    }
  );
  return Replies;
};
