const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  sellerId: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true, "seller required"],
  },
  name: {
    type: String,
    required: [true, "product name required"],
  },
  category: {
    type: String,
    required: [true, "product category required"],
  },
  price: {
    type: Number,
    required: [true, "product price required"],
  },
  image: {
    type: String,
    required: [true, "product image required"],
    default: "https://picsum.photos/200/300",
  },
});

const Products = mongoose.model("Products", productSchema);

module.exports = Products;
