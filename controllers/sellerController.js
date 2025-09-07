const bcrypt = require("bcrypt");

const Seller = require("../model/sellerSchema");
const CustomError = require("../utility/customError");
const jwt = require("jsonwebtoken");
const Products = require("../model/productSchema");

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

    const isExistingSeller = await Seller.findOne({ email });
    if (isExistingSeller) {
      return next(new CustomError(403, "Seller already exists !"));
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

    const sellerPayload = {
      username,
      email,
      password: hashedPassword,
    };

    const newSeller = new Seller(sellerPayload);
    await newSeller.save();

    return res.status(201).json({
      status: "success",
      message: "seller created successfully",
      user: {
        id: newSeller._id,
        username: newSeller.username,
        email: newSeller.email,
      },
    });
  } catch (error) {
    return next(new CustomError(error.message));
  }
};

const signin = async (req, res, next) => {
  try {
    let { email, password } = req.body;

    if (!email || !password) {
      return next(new CustomError(400, "email and password mandatory"));
    }

    email = email.toLowerCase();

    const seller = await Seller.findOne({ email });
    if (!seller) {
      return next(new CustomError(400, "Please signup first !"));
    }

    const isValidPassword = await bcrypt.compare(password, seller.password);

    if (!isValidPassword) {
      return next(new CustomError(400, "Incorrect password !"));
    }

    const jwtToken = await jwt.sign(
      { id: seller._id.toString(), role: "seller" },
      process.env.SECRET_KEY,
      {
        expiresIn: "15m",
        issuer: "icommerce",
      }
    );

    return res
      .cookie("sellerToken", jwtToken, {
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
    return next(new CustomError(error.message));
  }
};

const profile = async (req, res, next) => {
  try {
    const sellerId = req.user.id;

    if (!sellerId) {
      return next(new CustomError(401, "seller not authorized"));
    }

    const seller = await Seller.findById(sellerId).select("-password");

    if (!seller) {
      return next(new CustomError(404, "seller not found"));
    }

    return res
      .status(200)
      .json({ status: "success", message: "seller profile", seller: seller });
  } catch (error) {
    return next(new CustomError(error.message));
  }
};

const logout = async (req, res, next) => {
  try {
    if (!req.cookie.sellerToken) {
      return res
        .status(400)
        .json({ status: "failed", message: "no seller login found" });
    }
    return res
      .clearCookie("sellerToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
      })
      .json({ status: "success", message: "seller logout successfully" });
  } catch (error) {
    return next(new CustomError(error.message));
  }
};

const sellerAllProducts = async (req, res, next) => {
  const sellerData = req.user;
  if (sellerData.role !== "seller") {
    return next(
      new CustomError(400, "only seller login can access this route")
    );
  }
  console.log(sellerData);
  const seller = await Seller.findById(sellerData.id).select("-password");
  // console.log("seller-token: ", seller);

  if (!seller) {
    return next(new CustomError(404, "seller not found !"));
  }

  const allProducts = await Products.find({ sellerId: sellerData.id });

  if (Object.keys(allProducts).length === 0) {
    return res
      .status(200)
      .json({ status: "success", message: "no products found" });
  }

  return res.status(200).json({
    status: "success",
    message: "products fetch successfully",
    products: allProducts,
  });
};

const viewProduct = async (req, res, next) => {
  try {
    const sellerData = req.user;
    const { productId } = req.params;

    if (sellerData.role !== "seller") {
      return next(new CustomError(400, "no seller login found !"));
    }
    const seller = await Seller.findById(sellerData.id).select("-password");

    if (!seller) {
      return next(new CustomError(404, "seller not found !"));
    }

    const product = await Products.findById(productId);

    if (!product) {
      return next(new CustomError(404, "product not found !"));
    }

    return res.status(200).json({
      status: "success",
      message: "product fetch successfully",
      product: product,
    });
  } catch (error) {
    return next(new CustomError(error.message));
  }
};

const addProduct = async (req, res, next) => {
  let { name, category, price } = req.body;
  const sellerData = req.user;

  if (sellerData.role !== "seller") {
    return next(
      new CustomError(400, "only seller login can access this route")
    );
  }
  const seller = await Seller.findById(sellerData.id).select("-password");
  if (!seller) {
    return next(new CustomError(404, "seller not found !"));
  }

  if (!name || !category || !price) {
    return next(new CustomError(400, "name, category, price is required !"));
  }
  const newProductPayload = {
    sellerId: sellerData.id,
    name,
    category,
    price,
  };
  const newProduct = new Products(newProductPayload);
  await newProduct.save();

  return res.status(201).json({
    status: "success",
    message: "new product created successfully",
    product: newProduct,
  });
};

const updateProduct = async (req, res, next) => {
  try {
    let { name, category, price } = req.body;
    const { productId } = req.params;
    const sellerData = req.user;

    if (sellerData.role !== "seller") {
      return next(
        new CustomError(400, "only seller login can access this route")
      );
    }
    const seller = await Seller.findById(sellerData.id).select("-password");
    if (!seller) {
      return next(new CustomError(404, "seller not found !"));
    }

    if (!name || !category || !price) {
      return next(new CustomError(400, "name, category, price is required !"));
    }

    const updatedProduct = await Products.findOneAndUpdate(
      {
        _id: productId,
        sellerId: seller._id,
      },
      { name, category, price },
      { new: true, runValidators: true }
    );

    if (!updatedProduct) {
      return next(new CustomError(404, "Product not found or not yours"));
    }

    return res.status(201).json({
      status: "success",
      message: " product updated successfully",
      product: updatedProduct,
    });
  } catch (error) {
    return next(new CustomError(error.message));
  }
};

const deleteProduct = async (req, res, next) => {
  const { productId } = req.params;
  const sellerData = req.user;

  if (sellerData.role !== "seller") {
    return next(
      new CustomError(400, "only seller login can access this route")
    );
  }
  const seller = await Seller.findById(sellerData.id).select("-password");
  if (!seller) {
    return next(new CustomError(404, "seller not found !"));
  }

  const deletedProduct = await Products.findOneAndDelete({
    sellerId: seller._id,
    _id: productId,
  });

  if (!deleteProduct) {
    return next(new CustomError(500, "something went wrong !"));
  }

  return res
    .status(200)
    .json({ status: "success", message: "product removed !" });
};

module.exports = {
  signup,
  signin,
  profile,
  logout,
  sellerAllProducts,
  viewProduct,
  addProduct,
  updateProduct,
  deleteProduct,
};
