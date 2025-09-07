const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const Seller = require("../model/sellerSchema");
const Products = require("../model/productSchema");
const CustomError = require("../utility/customError");

const {
  signup,
  signin,
  profile,
  logout,
  sellerAllProducts,
  viewProduct,
  addProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/sellerController");

// Mocks
jest.mock("../model/sellerSchema");
jest.mock("../model/productSchema");
jest.mock("bcrypt");
jest.mock("jsonwebtoken");

// Helper for mock res & next
const mockResponse = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.cookie = jest.fn().mockReturnValue(res);
  res.clearCookie = jest.fn().mockReturnValue(res);
  return res;
};

describe("Seller Controller Tests", () => {
  let req, res, next;

  beforeEach(() => {
    req = { body: {}, params: {}, user: {}, cookie: {} };
    res = mockResponse();
    next = jest.fn();
    jest.clearAllMocks();
  });

  // ---------------- signup ----------------
  describe("signup", () => {
    test("should fail if missing fields", async () => {
      req.body = {};
      await signup(req, res, next);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    test("should fail if invalid email", async () => {
      req.body = { username: "aman", email: "badmail", password: "Pass@1234" };
      await signup(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if seller already exists", async () => {
      req.body = {
        username: "aman",
        email: "test@test.com",
        password: "Pass@1234",
      };
      Seller.findOne.mockResolvedValue({ email: "test@test.com" });
      await signup(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if password invalid", async () => {
      req.body = { username: "aman", email: "test@test.com", password: "123" };
      Seller.findOne.mockResolvedValue(null);
      await signup(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should create seller successfully", async () => {
      req.body = {
        username: "aman",
        email: "test@test.com",
        password: "Pass@1234",
      };
      Seller.findOne.mockResolvedValue(null);
      bcrypt.hash.mockResolvedValue("hashedpass");
      const save = jest.fn().mockResolvedValue(true);
      Seller.mockImplementation(() => ({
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
    test("should fail if missing fields", async () => {
      req.body = {};
      await signin(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if seller not found", async () => {
      req.body = { email: "test@test.com", password: "123" };
      Seller.findOne.mockResolvedValue(null);
      await signin(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if password incorrect", async () => {
      req.body = { email: "test@test.com", password: "wrong" };
      Seller.findOne.mockResolvedValue({
        email: "test@test.com",
        password: "hashed",
      });
      bcrypt.compare.mockResolvedValue(false);
      await signin(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should login successfully", async () => {
      req.body = { email: "test@test.com", password: "Pass@1234" };
      Seller.findOne.mockResolvedValue({
        _id: "123",
        email: "test@test.com",
        password: "hashed",
      });
      bcrypt.compare.mockResolvedValue(true);
      jwt.sign.mockReturnValue("jwt123");
      await signin(req, res, next);
      expect(res.cookie).toHaveBeenCalledWith(
        "sellerToken",
        "jwt123",
        expect.objectContaining({ httpOnly: true })
      );
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ token: "jwt123" })
      );
    });
  });

  // ---------------- profile ----------------
  describe("profile", () => {
    test("should fail if no sellerId", async () => {
      req.user = {};
      await profile(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if seller not found", async () => {
      req.user = { id: "123" };
      Seller.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue(null),
      });
      await profile(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should return seller profile", async () => {
      req.user = { id: "123" };
      Seller.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue({ _id: "123", username: "aman" }),
      });
      await profile(req, res, next);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ seller: { _id: "123", username: "aman" } })
      );
    });
  });

  // ---------------- logout ----------------
  describe("logout", () => {
    test("should fail if no cookie found", async () => {
      req.cookie = {};
      await logout(req, res, next);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    test("should clear cookie and logout", async () => {
      req.cookie = { sellerToken: "jwt123" };
      await logout(req, res, next);
      expect(res.clearCookie).toHaveBeenCalledWith(
        "sellerToken",
        expect.objectContaining({ httpOnly: true })
      );
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ status: "success" })
      );
    });
  });

  // ---------------- sellerAllProducts ----------------
  describe("sellerAllProducts", () => {
    test("should fail if not seller role", async () => {
      req.user = { role: "buyer" };
      await sellerAllProducts(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if seller not found", async () => {
      req.user = { id: "123", role: "seller" };
      Seller.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue(null),
      });
      await sellerAllProducts(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should return empty products", async () => {
      req.user = { id: "123", role: "seller" };
      Seller.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue({ _id: "123" }),
      });
      Products.find.mockResolvedValue([]);
      await sellerAllProducts(req, res, next);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ message: "no products found" })
      );
    });

    test("should return seller products", async () => {
      req.user = { id: "123", role: "seller" };
      Seller.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue({ _id: "123" }),
      });
      Products.find.mockResolvedValue([{ name: "p1" }]);
      await sellerAllProducts(req, res, next);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ products: [{ name: "p1" }] })
      );
    });
  });

  // ---------------- viewProduct ----------------
  describe("viewProduct", () => {
    test("should fail if not seller role", async () => {
      req.user = { role: "buyer" };
      req.params = { productId: "p1" };
      await viewProduct(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if seller not found", async () => {
      req.user = { id: "123", role: "seller" };
      req.params = { productId: "p1" };
      Seller.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue(null),
      });
      await viewProduct(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if product not found", async () => {
      req.user = { id: "123", role: "seller" };
      req.params = { productId: "p1" };
      Seller.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue({ _id: "123" }),
      });
      Products.findById.mockResolvedValue(null);
      await viewProduct(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should return product details", async () => {
      req.user = { id: "123", role: "seller" };
      req.params = { productId: "p1" };
      Seller.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue({ _id: "123" }),
      });
      Products.findById.mockResolvedValue({ _id: "p1", name: "p1" });
      await viewProduct(req, res, next);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ product: { _id: "p1", name: "p1" } })
      );
    });
  });

  // ---------------- addProduct ----------------
  describe("addProduct", () => {
    test("should fail if not seller role", async () => {
      req.user = { role: "buyer" };
      await addProduct(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if seller not found", async () => {
      req.user = { id: "123", role: "seller" };
      Seller.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue(null),
      });
      await addProduct(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if fields missing", async () => {
      req.user = { id: "123", role: "seller" };
      Seller.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue({ _id: "123" }),
      });
      req.body = {};
      await addProduct(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should create new product", async () => {
      req.user = { id: "123", role: "seller" };
      req.body = { name: "p1", category: "c1", price: 100 };
      Seller.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue({ _id: "123" }),
      });
      const save = jest.fn().mockResolvedValue(true);
      Products.mockImplementation(() => ({
        save,
        _id: "p1",
        name: "p1",
        category: "c1",
        price: 100,
      }));
      await addProduct(req, res, next);
      expect(res.status).toHaveBeenCalledWith(201);
    });
  });

  // ---------------- updateProduct ----------------
  describe("updateProduct", () => {
    test("should fail if not seller role", async () => {
      req.user = { role: "buyer" };
      await updateProduct(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if seller not found", async () => {
      req.user = { id: "123", role: "seller" };
      Seller.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue(null),
      });
      await updateProduct(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should update product successfully", async () => {
      req.user = { id: "123", role: "seller" };
      req.params = { productId: "p1" };
      req.body = { name: "p1", category: "c1", price: 200 };
      Seller.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue({ _id: "123" }),
      });
      Products.findOneAndUpdate.mockResolvedValue({ _id: "p1", name: "p1" });
      await updateProduct(req, res, next);
      expect(res.status).toHaveBeenCalledWith(201);
    });
  });

  // ---------------- deleteProduct ----------------
  describe("deleteProduct", () => {
    test("should fail if not seller role", async () => {
      req.user = { role: "buyer" };
      await deleteProduct(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should fail if seller not found", async () => {
      req.user = { id: "123", role: "seller" };
      Seller.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue(null),
      });
      await deleteProduct(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(CustomError));
    });

    test("should delete product successfully", async () => {
      req.user = { id: "123", role: "seller" };
      req.params = { productId: "p1" };
      Seller.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue({ _id: "123" }),
      });
      Products.findOneAndDelete.mockResolvedValue({ _id: "p1" });
      await deleteProduct(req, res, next);
      expect(res.status).toHaveBeenCalledWith(200);
    });
  });
});
