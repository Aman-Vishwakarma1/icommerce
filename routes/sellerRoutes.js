const express = require("express");
const route = express.Router();

const validationHandler = require("../middleware/userValidationHandler");

route.post("/signup", require("../controllers/sellerController").signup);

route.post("/signin", require("../controllers/sellerController").signin);

route.get(
  "/profile",
  validationHandler,
  require("../controllers/sellerController").profile
);
route.get(
  "/logout",
  validationHandler,
  require("../controllers/sellerController").logout
);

route.get(
  "/allProducts",
  validationHandler,
  require("../controllers/sellerController").sellerAllProducts
);

route.get(
  "/view-product/:productId",
  validationHandler,
  require("../controllers/sellerController").viewProduct
);

route.post(
  "/addProduct",
  validationHandler,
  require("../controllers/sellerController").addProduct
);

route.put(
  "/updateProduct/:productId",
  validationHandler,
  require("../controllers/sellerController").updateProduct
);

route.delete(
  "/deleteProduct/:productId",
  validationHandler,
  require("../controllers/sellerController").deleteProduct
);
module.exports = route;
