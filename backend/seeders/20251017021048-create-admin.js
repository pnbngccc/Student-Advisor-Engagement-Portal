"use strict";
const bcrypt = require("bcrypt");
require("dotenv").config();

module.exports = {
  async up(queryInterface, Sequelize) {
    const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);

    await queryInterface.bulkInsert(
      "Users",
      [
        {
          fullname: "Admin",
          username: "admin",
          password: hashedPassword,
          avatar: null,
          email: "admin@gmail.com",
          phone: "0123456789",
          role: "admin",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      {}
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("Users", { username: "admin" }, {});
  },
};
