const express = require("express");
const authenticate = require("../middlewares/authenticate");
const { getUploadSignatureController } = require("../controller/upload.controller");

const router = express.Router();

// Require authentication for upload signature generation
router.use(authenticate);

// Generate upload signature
router.get("/signature", getUploadSignatureController);
router.post("/signature", getUploadSignatureController);

module.exports = router;
