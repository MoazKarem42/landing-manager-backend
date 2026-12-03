const { validationResult } = require("express-validator");
const appError = require("../utils/app.error");
const { FAIL } = require("../utils/http.status");

module.exports = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const message = errors
      .array()
      .map((e) => e.msg)
      .join(", ");
    return next(appError.createError(FAIL, message, 400));
  }
  next();
};
