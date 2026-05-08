"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Connections", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      mentorId: {
        type: Sequelize.INTEGER,
      },
      studentId: {
        type: Sequelize.STRING(10),
      },
      status: {
        type: Sequelize.ENUM("pending", "accepted", "rejected", "cancelled"),
        defaultValue: "pending",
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
    await queryInterface.addIndex("Connections", ["mentorId", "studentId"], {
      unique: true,
      name: "unique_connection_mentor_student",
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex(
      "Connections",
      "unique_connection_mentor_student"
    );
    await queryInterface.dropTable("Connections");
  },
};
