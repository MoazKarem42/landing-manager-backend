const User = require("../models/user.model");
const appError = require("../utils/app.error");
const { FAIL } = require("../utils/http.status");

const checkUserByEmail = async (email) => {
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+password +passwordResetCode",
  );

  if (!user) {
    throw appError.createError(FAIL, "No User Found With This Email", 404);
  }

  return user;
};

module.exports = checkUserByEmail;