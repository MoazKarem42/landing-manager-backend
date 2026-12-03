const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const compression = require("compression");
const { ERROR } = require("./utils/http.statuse");
const uploadRouter = require("./routes/upload.route");
const app = express();

app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

app.get("/health", (req, res) => res.json({ status: "ok" }));



// cash db
const mongoose = require("mongoose");
let cachedConnectDB = null;
app.use(async (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    try {
      if (!cachedConnectDB) {
        cachedConnectDB = require("../server").connectDB;
      }
      await cachedConnectDB();
    } catch (err) {
      return res.status(503).json({
        status: 503,
        message: "Database connection failed",
        statusText: "error",
        data: null,
      });
    }
  }
  next();
});


//=============== ALL ROUTES
app.use("/api/uploads", uploadRouter);






//=============== UN FOUNDED ROUTES
app.use((req, res) => {
  return res.status(404).json({
    status: ERROR,
    message: "This Route Not Found",
  });
});

//=============== CATCH GLOBAL ERRORS
app.use((error, req, res, next) => {
  console.error(error);

  if (error.name === "ValidationError") {
    return res.status(400).json({
      status: 400,
      message: error.message,
      statusText: ERROR,
      data: null,
    });
  }

  if (error.code === 11000) {
    const field = Object.keys(error.keyValue || {})[0];
    return res.status(409).json({
      status: 409,
      message: `${field} already exists010`,
      statusText: ERROR,
      data: null,
    });
  }

  if (error.name === "MulterError") {
    return res.status(400).json({
      status: 400,
      message:
        error.code === "LIMIT_UNEXPECTED_FILE"
          ? `Unexpected field '${error.field}'. Make sure the form-data field name has no extra spaces and matches the expected field name.`
          : error.message,
      statusText: ERROR,
      data: null,
    });
  }

  res.status(error.statusCode || 500).json({
    status: error.statusCode || 500,
    message: error.message,
    statusText: error.statusText || ERROR,
    data: null,
  });
});

module.exports = app;
