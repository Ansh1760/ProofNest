import crypto from 'crypto';

/**
 * Compute SHA-256 hex digest of a Buffer.
 */
export function sha256Buffer(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

/**
 * Compute SHA-256 hex digest of a string (used for hashing refresh, reset, verification, and share tokens).
 */
export function sha256String(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

/**
 * Generate a cryptographically random URL-safe token.
 */
export function generateRandomToken(byteLength = 32) {
  return crypto.randomBytes(byteLength).toString('hex');
}

/**
 * Constant-time string comparison for hashes.
 */
export function safeCompareHex(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}
