const jwt = require("jsonwebtoken");

const userValidationHandler = (req, res, next) => {
  let jwtToken = req.cookies?.token || req.cookies?.sellerToken;

  if (!jwtToken) {
    return res
      .status(403)
      .json({ status: "error", message: "No token provided" });
  }

  jwt.verify(jwtToken, process.env.SECRET_KEY, (err, decoded) => {
    if (err) {
      return res.status(401).json({ status: "error", message: "Unauthorized" });
    }
    req.user = decoded;
    next();
  });
};

module.exports = userValidationHandler;
