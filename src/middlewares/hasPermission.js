const appError = require("../utils/app.error");
const { ERROR } = require("../utils/http.status");
const { ADMIN } = require("../utils/roles");

const hasPermission = (requiredPermission) => {
  return (req, res, next) => {
    const { role, permissions = [] } = req.user;

    if (role === ADMIN || permissions.includes(requiredPermission)) {
      return next();
    }

    const error = appError.createError(
      ERROR,
      `Access Denied: You Need '${requiredPermission}' Permission`,
      403,
    );
    return next(error);
  };
};

module.exports = hasPermission;