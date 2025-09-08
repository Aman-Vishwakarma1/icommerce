const express = require("express");
const dotenv = require("dotenv");
const chalk = require("chalk");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const expressRateLimit = require("express-rate-limit");

const { errorHandler } = require("./middleware/errorHandler");
const customError = require("./utility/customError");
const connectDb = require("./utility/dbConnect");

const app = express();
dotenv.config();
const PORT = process.env.PORT || 3000;
connectDb();

app.use(
  "/",
  expressRateLimit({
    max: 500,
    windowMs: 60 * 60 * 1000,
    message: "Too Many Request, try after 1 hour !",
  })
);
app.use(cors());
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/user", require("./routes/userRoutes"));

app.use("/seller", require("./routes/sellerRoutes"));

app.get("/", (req, res) => {
  console.log("hi");
  return res.json({ status: "success", message: "Welcome to iCommerce API" });
});

app.use((req, res, next) => {
  return next(new customError(404, "Route not found"));
});

app.use(errorHandler);

app.listen(PORT, (err) => {
  if (err) {
    console.error(chalk.bgRed(err));
    throw new customError(500, "Unable to start server");
  }
  console.clear();
  console.log(chalk.bgGreen(`Server is running on http://localhost:${PORT}`));
});
