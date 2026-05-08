"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Notifications", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      messages: {
        type: Sequelize.STRING,
      },

      is_read: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },

      type: {
        type: Sequelize.ENUM(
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
      userId: {
        type: Sequelize.INTEGER,
      },
      appointmentId: {
        type: Sequelize.INTEGER,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("Notifications");
  },
};
