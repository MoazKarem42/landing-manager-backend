const appError = require("../utils/app.error");
const { ERROR } = require("../utils/http.status");

const allowedTo = (...roles) => {
  return (req, res, next) => {
    const userRole = req.user.role;

    if (!roles.includes(userRole)) {
      const error = appError.createError(
        ERROR,
        "Access Denied: Your User Role Does Not Have Permission",
        403,
      );
      return next(error);
    }

    next();
  };
};

module.exports = allowedTo;
