import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

if (isProd) {
  const required = ['MONGODB_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'CLIENT_URL'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
  }
}

export const env = {
  nodeEnv,
  isProd,
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || '',
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET || 'dev-only-access-secret-do-not-use-in-production-32chars',
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET || 'dev-only-refresh-secret-do-not-use-in-production-32chars',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresDays: Number(process.env.JWT_REFRESH_EXPIRES_DAYS) || 7,
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || (nodeEnv === 'test' ? 6 : 12),
  maxFileSizeBytes: Number(process.env.MAX_FILE_SIZE_BYTES) || 5 * 1024 * 1024, // 5 MB default
  defaultUserStorageQuotaBytes:
    Number(process.env.DEFAULT_USER_STORAGE_QUOTA_BYTES) || 50 * 1024 * 1024, // 50 MB default (Atlas free-tier friendly)
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  emailFrom: process.env.EMAIL_FROM || 'ProofNest <noreply@proofnest.local>',
  enableReminderCron: process.env.ENABLE_REMINDER_CRON !== 'false',
  reminderCronSchedule: process.env.REMINDER_CRON_SCHEDULE || '*/15 * * * *',
};
