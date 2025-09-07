const mongoose = require("mongoose");

const cartIteamSchema = require("./cartItemSchema");

const userSchema = new mongoose.Schema({
  role: {
    type: String,
    default: "user",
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
  cart: [cartIteamSchema],
});

const user = mongoose.model("user", userSchema);

module.exports = user;
