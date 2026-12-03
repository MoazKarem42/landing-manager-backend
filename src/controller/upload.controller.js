const cloudinary = require("../config/cloudinary");
const asyncErrorWrapper = require("../middlewares/error.middleware");
const { SUCCESS, ERROR } = require("../utils/http.status");
const appError = require("../utils/app.error");

/**
 * Controller to generate Cloudinary signature for direct client-side uploads.
 * Keeps CLOUD_API_SECRET securely on the server.
 */
const getUploadSignatureController = asyncErrorWrapper(async (req, res) => {
  const apiSecret = process.env.CLOUD_API_SECRET;
  const apiKey = process.env.CLOUD_API_KEY;
  const cloudName = process.env.CLOUD_NAME;

  if (!apiSecret || !apiKey || !cloudName) {
    throw appError.createError(
      ERROR,
      "Cloudinary credentials are not configured on server",
      500
    );
  }

  // Requested folder or default fallback
  const folder = req.query.folder || req.body?.folder || "clinics-erb";

  // Timestamp in seconds (Unix time)
  const timestamp = Math.round(new Date().getTime() / 1000);

  // Cloudinary signature parameters
  const paramsToSign = {
    folder,
    timestamp,
  };

  const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

  return res.status(200).json({
    status: SUCCESS,
    data: {
      signature,
      timestamp,
      apiKey,
      cloudName,
      folder,
    },
  });
});

module.exports = {
  getUploadSignatureController,
};
