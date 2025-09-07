const chalk = require("chalk");
const mongoose = require("mongoose");
const CustomError = require("./customError");

const connectDb = async () => {
  try {
    await mongoose.connect(process.env.MONGO_DB_URI);
    console.log(chalk.bgYellow("database connected !"));
  } catch (error) {
    throw new CustomError("Database connection error");
  }
};

module.exports = connectDb;
