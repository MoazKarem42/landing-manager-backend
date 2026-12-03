const nodemailer = require("nodemailer");
const fs = require("fs");
const path = require("path");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USERNAME,
    pass: process.env.EMAIL_PASSWORD,
  },
});

const sendOTPEmail = async (email, otp, name) => {
  const templatePath = path.join(
    __dirname,
    "../templates/emails/reset-password.html",
  );

  let html = fs.readFileSync(templatePath, "utf-8");

  html = html.replace("{{NAME}}", name).replace("{{OTP}}", otp);

  await transporter.sendMail({
    from: `"MedicalErb" <${process.env.EMAIL_USERNAME}>`,
    to: email,
    subject: "Reset Your Password - MedicalErb",
    html,
  });
};

module.exports = {
  sendOTPEmail,
};