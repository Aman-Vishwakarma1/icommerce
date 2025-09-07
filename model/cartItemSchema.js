const mongoose = require("mongoose");

const cartIteamSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true, "product required"],
    ref: "Products",
  },
  quantity: {
    type: Number,
    default: 1,
    min: 1,
  },
});

module.exports = cartIteamSchema;
