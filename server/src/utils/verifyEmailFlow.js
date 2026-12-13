import request from 'supertest';
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { createApp } from '../app.js';
import { verifySmtpConnection, sendEmail } from '../services/emailService.js';
import { processDueReminders } from '../jobs/reminderJob.js';
import { Reminder } from '../models/Reminder.js';
import { Notification } from '../models/Notification.js';

async function runEmailVerificationSuite() {
  console.info('[Email Check] 1. Verifying SMTP connection...');
  const smtpStatus = await verifySmtpConnection();
  console.info('[Email Check]', smtpStatus.message);

  if (!smtpStatus.ok) {
    console.error('[Email Check] Aborting live email test: please configure SMTP_USER and SMTP_PASS in server/.env.');
    process.exit(1);
  }

  const targetEmail = env.smtpUser;

  console.info('[Email Check] 2. Sending direct SMTP test email...');
  const directRes = await sendEmail({
    to: targetEmail,
    subject: 'ProofNest SMTP Connection Test',
    text: 'Your ProofNest Gmail SMTP integration is working.',
    html: '<p><strong>ProofNest:</strong> Your Gmail SMTP integration is working.</p>',
  });
  console.info('[Email Check] Direct test email sent. MessageId:', directRes.messageId);

  console.info('[Email Check] 3. Testing registration verification, password reset, and due-date reminder emails...');
  await connectDB();
  const app = createApp();
  const agent = request.agent(app);

  // Register with targetEmail to trigger verification email
  const regRes = await agent.post('/api/auth/register').send({
    name: 'SMTP Verification User',
    email: targetEmail,
    password: 'Password123',
  });
  if (regRes.status !== 201) {
    throw new Error(`Registration failed: ${regRes.body?.message}`);
  }
  console.info('[Email Check] Registration verification email triggered.');

  // Trigger forgot-password email
  const forgotRes = await request(app).post('/api/auth/forgot-password').send({
    email: targetEmail,
  });
  if (forgotRes.status !== 200) {
    throw new Error(`Forgot password failed: ${forgotRes.body?.message}`);
  }
  console.info('[Email Check] Password reset email triggered.');

  // Create electronics record with warranty expiring tomorrow -> auto-reminder
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const recRes = await agent.post('/api/records').send({
    category: 'electronics',
    title: 'SMTP Test Laptop Warranty',
    details: {
      productName: 'Test Laptop',
      warrantyExpiryDate: tomorrow,
    },
  });
  if (recRes.status !== 201) {
    throw new Error(`Record creation failed: ${recRes.body?.message}`);
  }

  // Run reminder processor
  const reminderRun = await processDueReminders(new Date());
  const remCount = await Reminder.countDocuments({ recordId: recRes.body.record._id });
  const notifCount = await Notification.countDocuments({ recordId: recRes.body.record._id });

  console.info(
    `[Email Check] Reminder job executed: reminders=${remCount}, notifications=${notifCount}, created=${reminderRun.createdCount}`
  );

  await disconnectDB();
  console.info('[Email Check] All SMTP & email workflow checks completed successfully.');
}

runEmailVerificationSuite().catch(async (err) => {
  console.error('[Email Check] Failed:', err.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
