import { Readable } from 'stream';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { getGridFSBucket } from '../config/db.js';
import { sha256Buffer } from '../utils/crypto.js';

/**
 * Upload a validated file Buffer to MongoDB GridFS and return { gridfsFileId, sha256Hash }.
 */
export async function uploadBufferToGridFS({ buffer, filename, mimeType, ownerId, recordId }) {
  const bucket = getGridFSBucket();
  const sha256Hash = sha256Buffer(buffer);

  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(filename, {
      contentType: mimeType,
      metadata: {
        ownerId: String(ownerId),
        recordId: String(recordId),
        sha256Hash,
      },
    });

    Readable.from(buffer)
      .pipe(uploadStream)
      .on('error', reject)
      .on('finish', () => {
        resolve({
          gridfsFileId: uploadStream.id,
          sha256Hash,
        });
      });
  });
}

/**
 * Open a readable stream from GridFS for an authorized file download/preview.
 */
export function openGridFSDownloadStream(gridfsFileId) {
  const bucket = getGridFSBucket();
  const objectId =
    gridfsFileId instanceof mongoose.Types.ObjectId
      ? gridfsFileId
      : new mongoose.Types.ObjectId(gridfsFileId);
  return bucket.openDownloadStream(objectId);
}

/**
 * Compute SHA-256 hash of a file currently stored in GridFS by streaming its chunks.
 */
export async function computeGridFSFileSha256(gridfsFileId) {
  const bucket = getGridFSBucket();
  const objectId =
    gridfsFileId instanceof mongoose.Types.ObjectId
      ? gridfsFileId
      : new mongoose.Types.ObjectId(gridfsFileId);

  const files = await bucket.find({ _id: objectId }).toArray();
  if (!files || files.length === 0) {
    return null;
  }

  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = bucket.openDownloadStream(objectId);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

/**
 * Permanently delete a file and its chunks from MongoDB GridFS.
 */
export async function deleteGridFSFile(gridfsFileId) {
  if (!gridfsFileId) return;
  const bucket = getGridFSBucket();
  const objectId =
    gridfsFileId instanceof mongoose.Types.ObjectId
      ? gridfsFileId
      : new mongoose.Types.ObjectId(gridfsFileId);

  try {
    await bucket.delete(objectId);
  } catch (err) {
    // Ignore FileNotFound if already deleted
    if (!String(err.message || '').includes('FileNotFound')) {
      throw err;
    }
  }
}
