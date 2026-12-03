const { Server } = require("socket.io");
const socketAuthMiddleware = require("./socket.auth");

let io = null;


const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
    },
  });

 
  io.use(socketAuthMiddleware);

  io.on("connection", (socket) => {
    console.log(
      ` Socket connected: ${socket.id} (User: ${socket.userId}, Branch: ${socket.branchId || "none"})`
    );

    // Automatically join socket to their respective branch room
    if (socket.branchId) {
      const branchRoom = `branch:${socket.branchId}`;
      socket.join(branchRoom);
      console.log(` Socket ${socket.id} joined room ${branchRoom}`);
    }

    // Automatically join user-scoped room
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }

    // Support dynamic room joining (e.g. admin switching branch view)
    socket.on("join_branch", (branchId) => {
      if (branchId) {
        const branchRoom = `branch:${branchId}`;
        socket.join(branchRoom);
        console.log(` Socket ${socket.id} dynamically joined room ${branchRoom}`);
      }
    });

    socket.on("leave_branch", (branchId) => {
      if (branchId) {
        const branchRoom = `branch:${branchId}`;
        socket.leave(branchRoom);
        console.log(` Socket ${socket.id} left room ${branchRoom}`);
      }
    });

    socket.on("disconnect", (reason) => {
      console.log(`🔌 Socket disconnected: ${socket.id} (Reason: ${reason})`);
    });
  });

  return io;
};


const getIO = () => {
  if (!io) {
    console.warn(" Socket.io has not been initialized yet");
  }
  return io;
};

module.exports = {
  initSocket,
  getIO,
};
