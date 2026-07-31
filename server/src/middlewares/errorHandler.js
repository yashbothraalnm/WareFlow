const { ZodError } = require("zod");

class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: "Validation error",
      errors: err.errors.map((e) => ({ path: e.path.join("."), message: e.message })),
    });
  }

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  if (err && err.code === "P2002") {
    return res.status(409).json({
      message: `Duplicate value for field(s): ${err.meta && err.meta.target && err.meta.target.join(", ")}`,
    });
  }

  console.error(err);
  return res.status(500).json({ message: "Internal server error" });
}

module.exports = { ApiError, errorHandler };
