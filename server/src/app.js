import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { sanitizeRequest, csrfOriginCheck } from './middleware/sanitize.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import recordRoutes from './routes/recordRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import reminderRoutes from './routes/reminderRoutes.js';
import disputeRoutes from './routes/disputeRoutes.js';
import shareRoutes from './routes/shareRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';

export function createApp() {
  const app = express();

  if (env.isProd) {
    app.set('trust proxy', 1);
  }

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'blob:'],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
        },
      },
    })
  );

  const allowedOrigins = String(env.clientUrl || '')
    .split(',')
    .map((u) => {
      try {
        return new URL(u.trim()).origin;
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitizeRequest);
  app.use(csrfOriginCheck);

  app.get('/api/health', (_req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    res.status(dbConnected ? 200 : 503).json({
      success: dbConnected,
      service: 'ProofNest API',
      status: dbConnected ? 'healthy' : 'degraded',
      database: dbConnected ? 'connected' : 'disconnected',
      storage: 'mongodb-gridfs',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', apiLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/records', recordRoutes);
  app.use('/api/documents', documentRoutes);
  app.use('/api/disputes', disputeRoutes);
  app.use('/api', reminderRoutes);
  app.use('/api', shareRoutes);
  app.use('/api', dashboardRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
