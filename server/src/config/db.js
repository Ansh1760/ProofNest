import mongoose from 'mongoose';
import { env } from './env.js';

let gridFSBucket = null;
let memoryServer = null;

/**
 * Connect to MongoDB (Atlas/local via MONGODB_URI, or mongodb-memory-server in dev/test fallback)
 * and initialize the GridFSBucket for private document storage.
 */
export async function connectDB() {
  if (mongoose.connection.readyState === 1 && gridFSBucket) {
    return { connection: mongoose.connection, gridFSBucket };
  }

  let uri = env.isTest ? '' : env.mongodbUri;

  if (!uri) {
    if (env.isProd) {
      throw new Error('MONGODB_URI is required in production.');
    }
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('proofnest');
    if (!env.isTest) {
      console.info('[DB] MONGODB_URI not set — using local mongodb-memory-server instance.');
    }
  }

  await mongoose.connect(uri, {
    autoIndex: !env.isProd,
  });

  gridFSBucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: 'documents',
  });

  if (!env.isTest) {
    console.info('[DB] MongoDB connected and GridFS bucket "documents" initialized.');
  }

  return { connection: mongoose.connection, gridFSBucket };
}

/**
 * Returns the active GridFSBucket instance.
 */
export function getGridFSBucket() {
  if (!gridFSBucket) {
    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      gridFSBucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
        bucketName: 'documents',
      });
      return gridFSBucket;
    }
    throw new Error('GridFSBucket is not initialized. Call connectDB() first.');
  }
  return gridFSBucket;
}

/**
 * Gracefully close MongoDB connection and stop in-memory server if running.
 */
export async function disconnectDB() {
  gridFSBucket = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
