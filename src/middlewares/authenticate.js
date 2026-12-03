const jwt = require("jsonwebtoken");

const appError = require("../utils/app.error");
const { ERROR } = require("../utils/http.status");
const User = require("../models/user.model");

const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;

  if (!authHeader) {
    const error = appError.createError(ERROR, "Token Is Required", 401);
    return next(error);
  }

  const token = authHeader.split(" ")[1];

  try {
    const decodedToken = jwt.verify(token, process.env.JWT_SECRET_KEY);

    const user = await User.findById(decodedToken._id);

    if (!user) {
      const error = appError.createError(ERROR, "This User No Longer Exists", 401);
      return next(error);
    }

    if (!user.isActive) {
      const error = appError.createError(
        ERROR,
        "This account is deactivated. Please contact support.",
        403,
      );
      return next(error);
    }

    req.user = user;
    req.clinicId = user.clinicId;
    next();
  } catch (err) {
    const error = appError.createError(ERROR, err.message, 401);
    return next(error);
  }
};

module.exports = authenticate;