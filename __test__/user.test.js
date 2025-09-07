const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const User = require("../model/userSchema");
const Products = require("../model/productSchema");
const { findById } = require("../model/sellerSchema");
const CustomError = require("../utility/customError");

const {
  signup,
  signin,
  profile,
  logout,
  getCartItems,
  allProducts,
  viewProduct,
} = require("../controllers/userController");

// Mock dependencies
jest.mock("../model/userSchema");
jest.mock("../model/productSchema");
jest.mock("../model/sellerSchema", () => ({ findById: jest.fn() }));
jest.mock("bcrypt");
jest.mock("jsonwebtoken");

// Helper to mock res & next
const mockResponse = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.cookie = jest.fn().mockReturnValue(res);
  res.clearCookie = jest.fn().mockReturnValue(res);
  return res;
};

describe("User Controller Tests", () => {
  let req, res, next;

  beforeEach(() => {
    req = { body: {}, params: {}, user: {} };
    res = mockResponse();
    next = jest.fn();
    jest.clearAllMocks();
  });

  // ---------------- signup ----------------
  describe("signup", () => {
    test("should fail if fields missing", async () => {
      req.body = {};
      await signup(req, res, next);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    test("should fail if invalid email", async () => {
      req.body = { username: "aman", email: "bademail", password: "Pass@1234" };
      await signup(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if user already exists", async () => {
      req.body = {
        username: "aman",
        email: "test@test.com",
        password: "Pass@1234",
      };
      User.findOne.mockResolvedValue({ email: "test@test.com" });
      await signup(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should create user", async () => {
      req.body = {
        username: "aman",
        email: "test@test.com",
        password: "Pass@1234",
      };
      User.findOne.mockResolvedValue(null);
      bcrypt.hash.mockResolvedValue("hashedpass");
      const save = jest.fn().mockResolvedValue(true);
      User.mockImplementation(() => ({
        save,
        _id: "123",
        username: "aman",
        email: "test@test.com",
      }));
      await signup(req, res, next);
      expect(res.status).toHaveBeenCalledWith(201);
    });
  });

  // ---------------- signin ----------------
  describe("signin", () => {
    test("should fail if missing credentials", async () => {
      req.body = {};
      await signin(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if user not found", async () => {
      req.body = { email: "test@test.com", password: "123" };
      User.findOne.mockResolvedValue(null);
      await signin(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if password incorrect", async () => {
      req.body = { email: "test@test.com", password: "wrong" };
      User.findOne.mockResolvedValue({
        email: "test@test.com",
        password: "hashed",
      });
      bcrypt.compare.mockResolvedValue(false);
      await signin(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should login successfully", async () => {
      req.body = { email: "test@test.com", password: "Pass@1234" };
      User.findOne.mockResolvedValue({
        _id: "123",
        email: "test@test.com",
        password: "hashed",
      });
      bcrypt.compare.mockResolvedValue(true);
      jwt.sign.mockReturnValue("token123");
      await signin(req, res, next);
      expect(res.cookie).toHaveBeenCalledWith(
        "token",
        "token123",
        expect.objectContaining({ httpOnly: true })
      );
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ status: "success", token: "token123" })
      );
    });
  });

  // ---------------- profile ----------------
  describe("profile", () => {
    test("should fail if no userId", async () => {
      req.user = {};
      await profile(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if user not found", async () => {
      req.user = { id: "123" };
      User.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue(null),
      });
      await profile(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should return profile", async () => {
      req.user = { id: "123" };
      User.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue({ _id: "123", username: "aman" }),
      });
      await profile(req, res, next);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "success",
          message: "user profile",
          user: { _id: "123", username: "aman" },
        })
      );
    });
  });

  // ---------------- logout ----------------
  describe("logout", () => {
    test("should clear cookie and logout", async () => {
      await logout(req, res, next);
      expect(res.clearCookie).toHaveBeenCalledWith(
        "token",
        expect.objectContaining({ httpOnly: true })
      );
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ status: "success" })
      );
    });
  });

  // ---------------- getCartItems ----------------
  describe("getCartItems", () => {
    test("should fail if not authorized", async () => {
      req.user = null;
      await getCartItems(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(Error));
    });

    test("should fail if user not found", async () => {
      req.user = "123";
      User.findById.mockReturnValue({
        select: jest.fn().mockReturnValue({
          populate: jest.fn().mockResolvedValue(null),
        }),
      });
      await getCartItems(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(Error));
    });

    test("should return empty cart message", async () => {
      req.user = "123";
      User.findById.mockReturnValue({
        select: jest.fn().mockReturnValue({
          populate: jest.fn().mockResolvedValue({ cart: [] }),
        }),
      });
      await getCartItems(req, res, next);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ message: "cart is empty" })
      );
    });

    test("should return cart items", async () => {
      req.user = "123";
      User.findById.mockReturnValue({
        select: jest.fn().mockReturnValue({
          populate: jest
            .fn()
            .mockResolvedValue({ cart: [{ productId: "p1" }] }),
        }),
      });
      await getCartItems(req, res, next);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ cartIteams: [{ productId: "p1" }] })
      );
    });
  });

  // ---------------- allProducts ----------------
  describe("allProducts", () => {
    test("should fail if no products", async () => {
      Products.find.mockResolvedValue([]);
      await allProducts(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(Error));
    });

    test("should return all products", async () => {
      Products.find.mockResolvedValue([{ name: "p1" }]);
      await allProducts(req, res, next);
      expect(res.status).toHaveBeenCalledWith(200);
    });
  });

  // ---------------- viewProduct ----------------
  describe("viewProduct", () => {
    test("should fail if product not found", async () => {
      req.params = { id: "123" };
      findById.mockResolvedValue(null);
      await viewProduct(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should return product details", async () => {
      req.params = { id: "123" };
      findById.mockResolvedValue({ _id: "123", name: "p1" });
      await viewProduct(req, res, next);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ product: { _id: "123", name: "p1" } })
      );
    });
  });
});
