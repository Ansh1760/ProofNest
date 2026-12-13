import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { startReminderCron, stopReminderCron } from './jobs/reminderJob.js';
import { verifySmtpConnection } from './services/emailService.js';

async function startServer() {
  await connectDB();
  const app = createApp();

  const server = app.listen(env.port, () => {
    console.info(`[ProofNest] Server running on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  verifySmtpConnection()
    .then((res) => console.info(`[Email] ${res.message}`))
    .catch((err) => console.error(`[Email] SMTP verification failed: ${err.message}`));

  startReminderCron();

  const shutdown = async () => {
    stopReminderCron();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('[ProofNest] Failed to start server:', err);
  process.exit(1);
});
