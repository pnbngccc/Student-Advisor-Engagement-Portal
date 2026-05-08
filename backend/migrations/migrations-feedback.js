"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Feedbacks", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      participantId: {
        type: Sequelize.INTEGER,
      },
      mentorId: {
        type: Sequelize.INTEGER,
      },
      appointmentId: {
        type: Sequelize.INTEGER,
      },
      type: {
        type: Sequelize.ENUM("mentor_to_student", "student_to_mentor"),
        defaultValue: "mentor_to_student",
      },
      evaluation: {
        type: Sequelize.STRING(20), 
      },
      note: {
        type: Sequelize.TEXT, 
      },
      rating: {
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
    await queryInterface.dropTable("Feedbacks");
  },
};
