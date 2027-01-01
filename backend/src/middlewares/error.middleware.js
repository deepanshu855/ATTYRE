import { config } from "../config/config.js";

const errorHandler = (err, req, res, next) => {
  const invalidSession = ["TokenExpiredError", "JsonWebTokenError", "NotBeforeError"].includes(err.name);
  const statusCode = invalidSession ? 401 : err.status || 500;

  const response = {
    success: false,
    message: invalidSession ? "Please sign in again." :
      statusCode >= 500 ? "Internal server error" : err.message,
  };

  if (Array.isArray(err.errors)) response.errors = err.errors.map(({ path, msg }) => ({ path, msg }));
  if (config.NODE_ENV === "development") response.stack = err.stack;

  res.status(statusCode).json(response);
};

export default errorHandler;
