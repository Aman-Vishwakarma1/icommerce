const express = require("express");
const route = express.Router();

const validationHandler = require("../middleware/userValidationHandler");

route.post("/signup", require("../controllers/userController").signup);
route.post("/signin", require("../controllers/userController").signin);
route.get(
  "/profile",
  validationHandler,
  require("../controllers/userController").profile
);
route.get(
  "/logout",
  validationHandler,
  require("../controllers/userController").logout
);
route.get(
  "/view-cart",
  validationHandler,
  require("../controllers/userController").getCartItems
);

route.get("/", require("../controllers/userController").allProducts);

route.get("/:id", require("../controllers/userController").viewProduct);

module.exports = route;
