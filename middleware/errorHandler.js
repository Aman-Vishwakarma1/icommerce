const chalk = require("chalk");
const customError = require("../utility/customError");

const errorHandler = (err, req, res, next) => {
  if (err instanceof customError) {
    console.error(chalk.bgRed(err.message, err.stack));
    return res.status(err.status).json({
      status: "error",
      message: err.message,
      stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
    });
  } else {
    console.error(chalk.bgRed(err.message, err.stack));
    return res
      .status(500)
      .json({ status: "error", message: "Internal Server Error" });
  }
};

module.exports = { errorHandler };
