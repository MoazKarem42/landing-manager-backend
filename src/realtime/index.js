const { initSocket, getIO } = require("./socket");
const socketAuthMiddleware = require("./socket.auth");

module.exports = {
  initSocket,
  getIO,
  socketAuthMiddleware,
};
