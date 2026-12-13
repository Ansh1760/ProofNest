import path from 'path';

export const ALLOWED_MIME_TYPES = {
  'application/pdf': ['.pdf'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
};

/**
 * Detect actual file type from magic bytes (file header signature).
 * Never trust client-supplied MIME types or extensions alone.
 */
export function detectMagicMimeType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // PDF: "%PDF-" (25 50 44 46 2D)
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return 'application/pdf';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

/**
 * Sanitize filename to prevent path traversal, control characters, and overly long names.
 */
export function sanitizeFilename(originalName) {
  const base = path.basename(String(originalName || 'document'));
  const cleaned = base
    .replace(/[\x00-\x1f\x7f<>:"/\\|?*]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'document';
  return cleaned.slice(0, 180);
}

/**
 * Validate uploaded file buffer, extension, and claimed MIME type.
 * Returns { valid, detectedMime, safeName, error }.
 */
export function validateUploadedFile(file) {
  if (!file || !file.buffer || !file.originalname) {
    return { valid: false, error: 'No file provided.' };
  }

  const safeName = sanitizeFilename(file.originalname);
  const ext = path.extname(safeName).toLowerCase();
  const detectedMime = detectMagicMimeType(file.buffer);

  if (!detectedMime || !ALLOWED_MIME_TYPES[detectedMime]) {
    return {
      valid: false,
      error: 'Unsupported or invalid file content. Allowed types: PDF, JPEG, PNG, WebP.',
    };
  }

  const allowedExts = ALLOWED_MIME_TYPES[detectedMime];
  if (!allowedExts.includes(ext)) {
    return {
      valid: false,
      error: `File extension "${ext || '(none)'}" does not match actual file content (${detectedMime}).`,
    };
  }

  return {
    valid: true,
    detectedMime,
    safeName,
  };
}
