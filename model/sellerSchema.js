const mongoose = require("mongoose");

const sellerSchema = new mongoose.Schema({
  role: {
    type: String,
    default: "seller",
  },
  username: {
    type: String,
    required: [true, "username is required field !"],
  },
  email: {
    type: String,
    required: [true, "email is required field !"],
  },
  password: {
    type: String,
    required: [true, "password is required field!"],
  },
});

const Seller = mongoose.model("Seller", sellerSchema);

module.exports = Seller;
