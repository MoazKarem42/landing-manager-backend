require("dotenv").config();
const http = require("http");
const mongoose = require("mongoose");
const app = require("./src/app");
const { initSocket } = require("./src/realtime/socket");

const httpServer = http.createServer(app);
initSocket(httpServer);

const connectDB = async () => {
  try {
    if (mongoose.connection.readyState >= 1) return;
    await mongoose.connect(process.env.DB_URL, {
      maxPoolSize: 50,
      minPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log(" MongoDB Connected Successfully");
  } catch (error) {
    console.error("❌ MongoDB Connection Failed:", error.message);
    throw error; 
  }
};

connectDB();

const isProduction = process.env.NODE_ENV === "production";
const BASE_URL = isProduction
  ? process.env.PRODUCTION_BASE_URL
  : process.env.LOCAL_BASE_URL;

if (require.main === module) {
  const PORT = process.env.PORT || 4000;
  httpServer.listen(PORT, () => {
    console.log(` Server running on port ${PORT}`);
  });
}

module.exports = app;
module.exports.httpServer = httpServer;
module.exports.connectDB = connectDB;