const axios = require("axios");

/**
 * Sends a WhatsApp message using configured provider (Meta Cloud API, UltraMsg, or generic REST API).
 * If no external provider is configured in .env, it safely logs and indicates sentViaApi: false.
 */
const sendWhatsAppMessage = async ({ to, message }) => {
  const apiUrl = process.env.WHATSAPP_API_URL;
  const token = process.env.WHATSAPP_TOKEN;

  if (!apiUrl || !token) {
    return {
      sentViaApi: false,
      provider: null,
      message: "No WhatsApp API credentials configured in .env; generated direct WhatsApp URL.",
    };
  }

  try {
    // UltraMsg / Generic POST payload
    const response = await axios.post(
      apiUrl,
      {
        to,
        body: message,
        message,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        timeout: 10000,
      }
    );

    return {
      sentViaApi: true,
      providerResponse: response.data,
    };
  } catch (error) {
    console.error("WhatsApp API dispatch error:", error.response?.data || error.message);
    return {
      sentViaApi: false,
      error: error.response?.data || error.message,
    };
  }
};

module.exports = {
  sendWhatsAppMessage,
};
