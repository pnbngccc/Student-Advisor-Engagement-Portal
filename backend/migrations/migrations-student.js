"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Students", {
      id: {
        allowNull: false,
        primaryKey: true,
        type: Sequelize.STRING(10),
      },

      userId: {
        type: Sequelize.INTEGER,
      },
      mainMentorId: {
        type: Sequelize.INTEGER,
      },
      major: {
        type: Sequelize.STRING(100),
      },
      mentor_note: {
        type: Sequelize.TEXT,
      },
      topic: {
        type: Sequelize.STRING(255),
      },
      goal: {
        type: Sequelize.STRING(255),
      },
      gpa: {
        type: Sequelize.FLOAT,
        defaultValue: 0.0,
      },
      credits_completed: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      credits_total: {
        type: Sequelize.INTEGER,
        defaultValue: 155,
      },
      isDeleted: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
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
    await queryInterface.dropTable("Students");
  },
};
