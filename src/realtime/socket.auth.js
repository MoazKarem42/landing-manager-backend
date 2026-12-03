const jwt = require("jsonwebtoken");
const User = require("../models/user.model");


const socketAuthMiddleware = async (socket, next) => {
  try {
    let token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization ||
      socket.handshake.query?.token;

    if (!token) {
      return next(new Error("Authentication error: Token is required"));
    }

    if (token.startsWith("Bearer ")) {
      token = token.slice(7).trim();
    }

    let decodedToken;
    try {
      decodedToken = jwt.verify(token, process.env.JWT_SECRET_KEY);
    } catch (err) {
      return next(new Error("Authentication error: Invalid or expired token"));
    }

    const user = await User.findById(decodedToken._id).select("-password").lean();

    if (!user) {
      return next(new Error("Authentication error: User not found"));
    }

    if (!user.isActive) {
      return next(new Error("Authentication error: Account is deactivated"));
    }

    socket.userId = user._id.toString();
    socket.branchId = user.branch
      ? user.branch.toString()
      : socket.handshake.auth?.branchId || socket.handshake.query?.branchId || null;
    socket.clinicId = user.clinicId ? user.clinicId.toString() : null;
    socket.user = user;

    next();
  } catch (error) {
    next(new Error(`Authentication error: ${error.message}`));
  }
};

module.exports = socketAuthMiddleware;
