const nodemailer = require('nodemailer');
const { env } = require('../config/env');

let transporter = null;
function getTransporter() {
  if (transporter) return transporter;
  if (!env.smtp.host) return null;
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
  });
  return transporter;
}

/**
 * Sends an email. Never throws - a failed email must not break a banking action.
 * Do NOT put balances or account numbers in email bodies.
 */
async function sendEmail({ to, subject, text, html }) {
  const t = getTransporter();
  if (!t) {
    if (!env.isProd) console.log(`[email not configured] To: ${to}\nSubject: ${subject}\n${text}\n`);
    return false;
  }
  try {
    await t.sendMail({ from: env.smtp.from, to, subject, text, html });
    return true;
  } catch (err) {
    console.error('Email failed:', err.message);
    return false;
  }
}

module.exports = sendEmail;
