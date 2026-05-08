"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Mentors", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },

      degree: {
        type: Sequelize.STRING,
      },
      isDeleted: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      experienceYears: {
        type: Sequelize.INTEGER,
      },
      position: {
        type: Sequelize.STRING(50),
      },
     
      specialization: {
        type: Sequelize.STRING(100),
      },
      description: {
        type: Sequelize.TEXT,
      },

      department: Sequelize.STRING(100),

      topic: {
        type: Sequelize.STRING(255),
      },
      goal: {
        type: Sequelize.STRING(255),
      },
      userId: {
        allowNull: false,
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
    await queryInterface.dropTable("Mentors");
  },
};
