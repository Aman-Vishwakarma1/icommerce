const bcrypt = require("bcrypt");

const User = require("../model/userSchema");
const CustomError = require("../utility/customError");
const jwt = require("jsonwebtoken");
const Products = require("../model/productSchema");
const { findById } = require("../model/sellerSchema");

//user signup route
//Method :  POST
//field : {username, email, password}
//access : public

const signup = async (req, res, next) => {
  try {
    let { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({
        status: "error",
        message: "username, email and password is required !",
      });
    }
    email = email.toLowerCase();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      return next(new CustomError(400, "Invaild Email !"));
    }

    const isExistingUser = await User.findOne({ email });
    if (isExistingUser) {
      return next(new CustomError(403, "User already exists !"));
    }

    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&]).{8,}$/;
    if (!passwordRegex.test(password)) {
      return next(
        new CustomError(
          400,
          "Password must be at least 8 characters long, include 1 number and 1 special character"
        )
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const userPayload = {
      username,
      email,
      password: hashedPassword,
    };

    const newUser = new User(userPayload);
    await newUser.save();

    return res.status(201).json({
      status: "success",
      message: "user created successfully",
      user: {
        id: newUser._id,
        username: newUser.username,
        email: newUser.email,
      },
    });
  } catch (error) {
    next(new CustomError(error.message));
  }
};

const signin = async (req, res, next) => {
  try {
    let { email, password } = req.body;

    if (!email || !password) {
      return next(new CustomError(400, "email and password mandatory"));
    }

    email = email.toLowerCase();

    const user = await User.findOne({ email });
    if (!user) {
      return next(new CustomError(400, "Please signup first !"));
    }

    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return next(new CustomError(400, "Incorrect password !"));
    }

    const jwtToken = await jwt.sign(
      { id: user._id.toString(), role: "user" },
      process.env.SECRET_KEY,
      {
        expiresIn: "15m",
        issuer: "icommerce",
      }
    );

    return res
      .cookie("token", jwtToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 15 * 60 * 1000,
      })
      .json({
        status: "success",
        message: "login successfull !",
        token: jwtToken,
      });
  } catch (error) {
    return next(error);
  }
};

const profile = async (req, res, next) => {
  try {
    const userId = req.user.id;

    if (!userId) {
      return next(new CustomError(401, "user not authorized"));
    }

    const user = await User.findById(userId).select("-password");

    if (!user) {
      return next(new CustomError(404, "user not found"));
    }

    return res
      .status(200)
      .json({ status: "success", message: "user profile", user: user });
  } catch (error) {
    return next(new CustomError(error.message));
  }
};

const logout = async (req, res, next) => {
  try {
    return res
      .clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
      })
      .json({ status: "success", message: "user logout successfully" });
  } catch (error) {
    return next(new customError(error.message));
  }
};

const getCartItems = async (req, res, next) => {
  try {
    const userId = req.user;
    if (!userId) {
      return next(new CustomError(401, "not authorized"));
    }
    const user = await User.findById(userId.id)
      .select("-password")
      .populate("cart.productId");

    if (!user) {
      return next(new CustomError(404, "user not found"));
    }

    const userCartIteams = user.cart;

    if (userCartIteams.length === 0) {
      return res
        .status(200)
        .json({ status: "success", message: "cart is empty" });
    }

    return res.status(200).json({
      status: "success",
      message: "products user have in its cart",
      cartIteams: userCartIteams,
    });
  } catch (error) {
    return next(new CustomError(500, error.message));
  }
};

const allProducts = async (req, res, next) => {
  try {
    const products = await Products.find();
    if (products.length === 0) {
      return next(new CustomError(200, "no products found"));
    }
    return res.status(200).json({
      status: "success",
      message: "all products on icommerce",
      products: products,
    });
  } catch (error) {
    return next(new CustomError(500, error.message));
  }
};

const viewProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await findById(id);
    if (!product) {
      return next(new CustomError(404, "product not found"));
    }

    return res.status(200).json({
      status: "success",
      message: "product details",
      product: product,
    });
  } catch (error) {
    return next(new CustomError(500, error.message));
  }
};

module.exports = {
  signup,
  signin,
  profile,
  logout,
  getCartItems,
  allProducts,
  viewProduct,
};
