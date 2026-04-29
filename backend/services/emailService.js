const nodemailer = require('nodemailer');

function isPlaceholder(value) {
  if (!value) return true;
  const normalized = String(value).trim().toLowerCase();
  return (
    normalized === 'your_email@gmail.com' ||
    normalized === 'your_app_password' ||
    normalized.includes('your_') ||
    normalized.includes('example.com')
  );
}

function getEmailConfigStatus() {
  const host = process.env.EMAIL_HOST || 'smtp.gmail.com';
  const port = Number(process.env.EMAIL_PORT || 587);
  const secure = process.env.EMAIL_SECURE === 'true';
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  return {
    configured: !isPlaceholder(user) && !isPlaceholder(pass),
    host,
    port,
    secure,
    user,
  };
}

function createTransporter() {
  const config = getEmailConfigStatus();
  if (!config.configured) return null;

  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

function getFromAddress(defaultName = 'DipoVerify') {
  const fromName = process.env.EMAIL_FROM_NAME || defaultName;
  const fromAddress = process.env.EMAIL_FROM || process.env.EMAIL_USER;
  return `"${fromName}" <${fromAddress}>`;
}

async function sendMail({ fromName, ...mailOptions }) {
  const transporter = createTransporter();
  if (!transporter) return false;

  await transporter.sendMail({
    from: mailOptions.from || getFromAddress(fromName),
    ...mailOptions,
  });

  return true;
}

async function verifySmtpConnection() {
  const transporter = createTransporter();
  if (!transporter) return false;
  await transporter.verify();
  return true;
}

module.exports = {
  createTransporter,
  getEmailConfigStatus,
  getFromAddress,
  sendMail,
  verifySmtpConnection,
};
