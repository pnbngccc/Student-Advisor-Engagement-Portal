"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Comments extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      Comments.belongsTo(models.User, { foreignKey: "userId", as: "user" });
      Comments.belongsTo(models.Posts, { foreignKey: "postId", as: "post" });
      Comments.hasMany(models.Replies, {
        as: "replies",
        foreignKey: "commentId",
      });
    }
  }
  Comments.init(
    {
      postId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      content: DataTypes.STRING,
      userId: DataTypes.INTEGER,
      isActive: DataTypes.BOOLEAN,
      reasonForHiding: DataTypes.STRING,
      isDeleted: DataTypes.BOOLEAN,
      deletedBy: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: "Comments",
    }
  );
  return Comments;
};
