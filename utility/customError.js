class CustomError extends Error {
  constructor(status, message) {
    const errorMessage = message || "Something went wrong";
    super(errorMessage);

    const statusCode = status || 500;
    this.status = statusCode;
  }
}

module.exports = CustomError;
