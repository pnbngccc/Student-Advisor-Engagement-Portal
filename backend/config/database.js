const { Sequelize } = require("sequelize");

const sequelize = new Sequelize("qlcvht", "root", null, {
  logging: console.log, 
  host: "localhost",
  dialect: "mysql",
  port: 3306,
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  logging: console.log,
});


const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log("Kết nối thành công!");
  } catch (error) {
    console.error("Không thể kết nối:", error);
  }
};

module.exports = { sequelize, connectDB };
