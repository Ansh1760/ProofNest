import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

function isPlaceholder(val) {
  return !val || val.includes('YOUR_GMAIL_ADDRESS') || val.includes('YOUR_GOOGLE_APP_PASSWORD');
}

export function isSmtpConfigured() {
  if (env.isTest) return false;
  return (
    Boolean(env.smtpHost) &&
    !isPlaceholder(env.smtpUser) &&
    !isPlaceholder(env.smtpPass)
  );
}

function getTransporter() {
  if (transporter) return transporter;

  if (isSmtpConfigured()) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
    return transporter;
  }

  // Fallback JSON transport in dev/test when SMTP is not configured
  transporter = nodemailer.createTransport({
    jsonTransport: true,
  });
  return transporter;
}

export function resetEmailTransporter() {
  transporter = null;
}

/**
 * Verify the active SMTP transporter connection using Nodemailer's transporter.verify().
 */
export async function verifySmtpConnection() {
  if (!isSmtpConfigured()) {
    return {
      ok: false,
      configured: false,
      message:
        'SMTP credentials are not configured (placeholder or empty values in server/.env).',
    };
  }

  const activeTransporter = getTransporter();
  await activeTransporter.verify();
  return {
    ok: true,
    configured: true,
    message: `SMTP connection verified successfully (${env.smtpHost}:${env.smtpPort}).`,
  };
}

/**
 * Send an email via configured SMTP, or log a safe summary in development fallback mode.
 */
export async function sendEmail({ to, subject, text, html }) {
  const activeTransporter = getTransporter();
  try {
    const info = await activeTransporter.sendMail({
      from: env.emailFrom,
      to,
      subject,
      text,
      html,
    });

    if (!isSmtpConfigured() && !env.isTest) {
      console.info(`[Email Fallback] To: ${to} | Subject: ${subject}`);
    } else if (isSmtpConfigured() && !env.isTest) {
      console.info(`[Email SMTP] Sent to: ${to} | Subject: ${subject} | MessageId: ${info.messageId}`);
    }

    return {
      accepted: isSmtpConfigured(),
      fallback: !isSmtpConfigured(),
      messageId: info.messageId,
    };
  } catch (err) {
    console.error('[Email SMTP Error]', {
      to,
      subject,
      code: err.code || 'SMTP_ERROR',
      responseCode: err.responseCode || null,
      message: err.message,
    });
    throw err;
  }
}
