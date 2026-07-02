require("dotenv").config();
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

async function main() {
  console.log("Connecting to smtp.gmail.com:587 ...");
  console.log("Using account:", process.env.EMAIL_USER);
  await transporter.verify();
  console.log("✅ SMTP connected!");

  console.log("Sending email to pkjiri@gmail.com ...");
  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: "pkjiri@gmail.com",
    subject: "Hello from Texas College Admissions",
    text: "Hello! This is a message from Texas College Admissions team.",
    html: "<p>Hello! 👋</p><p>This is a message from the <strong>Texas College Admissions</strong> team.</p>",
  });
  console.log("✅ Email sent! Message ID:", info.messageId);
}

main().catch((err) => {
  console.error("❌ Failed:", err.message);
  process.exit(1);
});
