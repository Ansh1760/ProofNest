import { z } from 'zod';
import { Document } from '../models/Document.js';
import { Record } from '../models/Record.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateUploadedFile } from '../utils/fileValidation.js';
import { safeCompareHex } from '../utils/crypto.js';
import {
  uploadBufferToGridFS,
  openGridFSDownloadStream,
  computeGridFSFileSha256,
  deleteGridFSFile,
} from '../services/gridfsService.js';
import { logAudit } from '../services/auditService.js';

export const updateDocumentSchema = z.object({
  displayName: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(1000).optional(),
  documentType: z.string().trim().max(60).optional(),
  tags: z.array(z.string().trim().max(40)).max(20).optional(),
  pairGroupId: z.string().trim().max(80).nullable().optional(),
  pairRole: z.enum(['before', 'after']).nullable().optional(),
  userCaptureDate: z
    .union([z.string(), z.date(), z.null()])
    .transform((v) => {
      if (!v) return null;
      const d = new Date(v);
      return Number.isNaN(d.getTime()) ? null : d;
    })
    .optional(),
});

export const listDocuments = asyncHandler(async (req, res) => {
  const { recordId, search, trashed = 'false', documentType, page = '1', limit = '30' } = req.query;

  const filter = {
    ownerId: req.user._id,
    isTrashed: trashed === 'true',
  };

  if (recordId) filter.recordId = recordId;
  if (documentType && documentType !== 'all') filter.documentType = documentType;

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ displayName: regex }, { description: regex }, { tags: regex }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 30));

  const [documents, total] = await Promise.all([
    Document.find(filter)
      .populate('recordId', 'title category')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Document.countDocuments(filter),
  ]);

  res.json({
    success: true,
    documents,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

export const uploadDocuments = asyncHandler(async (req, res) => {
  const {
    recordId,
    documentType = 'supporting_document',
    description = '',
    tags = '',
    pairGroupId = null,
    pairRole = null,
    userCaptureDate = null,
    ocrText = '',
    ocrExtracted = null,
  } = req.body;

  if (!recordId) {
    throw new AppError('recordId is required.', 400, 'MISSING_RECORD_ID');
  }

  const record = await Record.findOne({ _id: recordId, ownerId: req.user._id });
  if (!record) {
    throw new AppError('Target record not found.', 404, 'RECORD_NOT_FOUND');
  }

  const files = req.files && req.files.length > 0 ? req.files : req.file ? [req.file] : [];
  if (files.length === 0) {
    throw new AppError('At least one file is required.', 400, 'NO_FILES_PROVIDED');
  }

  // Validate all files before writing any to GridFS
  const validatedFiles = [];
  let batchSize = 0;

  for (const file of files) {
    const check = validateUploadedFile(file);
    if (!check.valid) {
      throw new AppError(check.error, 400, 'INVALID_FILE_CONTENT');
    }
    batchSize += file.size;
    validatedFiles.push({ file, ...check });
  }

  // Check user's MongoDB Atlas storage quota
  if (req.user.storageUsedBytes + batchSize > req.user.storageQuotaBytes) {
    throw new AppError(
      'Upload exceeds your available storage quota. Delete unused files from Trash to free space.',
      413,
      'STORAGE_QUOTA_EXCEEDED'
    );
  }

  const parsedTags = Array.isArray(tags)
    ? tags
    : String(tags)
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

  let parsedOcr = null;
  if (ocrExtracted) {
    try {
      parsedOcr = typeof ocrExtracted === 'string' ? JSON.parse(ocrExtracted) : ocrExtracted;
    } catch {
      parsedOcr = null;
    }
  }

  const parsedCaptureDate = userCaptureDate ? new Date(userCaptureDate) : null;
  const safeCaptureDate =
    parsedCaptureDate && !Number.isNaN(parsedCaptureDate.getTime()) ? parsedCaptureDate : null;

  const createdDocs = [];
  let totalUploadedBytes = 0;

  for (const item of validatedFiles) {
    const { gridfsFileId, sha256Hash } = await uploadBufferToGridFS({
      buffer: item.file.buffer,
      filename: item.safeName,
      mimeType: item.detectedMime,
      ownerId: req.user._id,
      recordId: record._id,
    });

    const doc = await Document.create({
      ownerId: req.user._id,
      recordId: record._id,
      gridfsFileId,
      originalName: item.safeName,
      displayName: item.safeName,
      mimeType: item.detectedMime,
      sizeBytes: item.file.size,
      sha256Hash,
      documentType,
      description,
      tags: parsedTags,
      pairGroupId: pairGroupId || null,
      pairRole: pairRole === 'before' || pairRole === 'after' ? pairRole : null,
      userCaptureDate: safeCaptureDate,
      ocrText: typeof ocrText === 'string' ? ocrText.slice(0, 15000) : '',
      ocrExtracted: parsedOcr,
    });

    createdDocs.push(doc);
    totalUploadedBytes += item.file.size;
  }

  await User.findByIdAndUpdate(req.user._id, {
    $inc: { storageUsedBytes: totalUploadedBytes },
  });

  await logAudit({
    ownerId: req.user._id,
    action: 'DOCUMENTS_UPLOADED',
    resourceType: 'document',
    resourceId: record._id,
    req,
    metadata: { count: createdDocs.length, bytes: totalUploadedBytes },
  });

  res.status(201).json({
    success: true,
    message: `${createdDocs.length} document(s) uploaded securely to MongoDB GridFS.`,
    documents: createdDocs,
  });
});

export const getDocument = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, ownerId: req.user._id })
    .populate('recordId', 'title category')
    .lean();

  if (!doc) {
    throw new AppError('Document not found.', 404, 'DOCUMENT_NOT_FOUND');
  }

  res.json({ success: true, document: doc });
});

export const streamDocumentFile = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, ownerId: req.user._id }).lean();
  if (!doc) {
    throw new AppError('Document not found.', 404, 'DOCUMENT_NOT_FOUND');
  }

  const isDownload = req.query.download === '1' || req.query.download === 'true';
  const dispositionType = isDownload ? 'attachment' : 'inline';

  res.setHeader('Content-Type', doc.mimeType);
  res.setHeader('Content-Length', String(doc.sizeBytes));
  res.setHeader(
    'Content-Disposition',
    `${dispositionType}; filename="${encodeURIComponent(doc.displayName)}"`
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');

  const stream = openGridFSDownloadStream(doc.gridfsFileId);
  stream.on('error', () => {
    if (!res.headersSent) {
      res.status(404).json({ success: false, message: 'Stored file not found in GridFS.' });
    }
  });
  stream.pipe(res);
});

export const updateDocument = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, ownerId: req.user._id });
  if (!doc) {
    throw new AppError('Document not found.', 404, 'DOCUMENT_NOT_FOUND');
  }

  const updates = req.body;
  if (updates.displayName !== undefined) doc.displayName = updates.displayName;
  if (updates.description !== undefined) doc.description = updates.description;
  if (updates.documentType !== undefined) doc.documentType = updates.documentType;
  if (updates.tags !== undefined) doc.tags = updates.tags;
  if (updates.pairGroupId !== undefined) doc.pairGroupId = updates.pairGroupId;
  if (updates.pairRole !== undefined) doc.pairRole = updates.pairRole;
  if (updates.userCaptureDate !== undefined) doc.userCaptureDate = updates.userCaptureDate;

  await doc.save();
  res.json({ success: true, message: 'Document updated.', document: doc });
});

export const trashDocument = asyncHandler(async (req, res) => {
  const doc = await Document.findOneAndUpdate(
    { _id: req.params.id, ownerId: req.user._id },
    { isTrashed: true, trashedAt: new Date() },
    { new: true }
  );
  if (!doc) {
    throw new AppError('Document not found.', 404, 'DOCUMENT_NOT_FOUND');
  }
  res.json({ success: true, message: 'Document moved to trash.', document: doc });
});

export const restoreDocument = asyncHandler(async (req, res) => {
  const doc = await Document.findOneAndUpdate(
    { _id: req.params.id, ownerId: req.user._id },
    { isTrashed: false, trashedAt: null },
    { new: true }
  );
  if (!doc) {
    throw new AppError('Document not found.', 404, 'DOCUMENT_NOT_FOUND');
  }
  res.json({ success: true, message: 'Document restored.', document: doc });
});

export const deleteDocumentPermanently = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, ownerId: req.user._id });
  if (!doc) {
    throw new AppError('Document not found.', 404, 'DOCUMENT_NOT_FOUND');
  }

  await deleteGridFSFile(doc.gridfsFileId);
  await Document.deleteOne({ _id: doc._id, ownerId: req.user._id });

  await User.findByIdAndUpdate(req.user._id, {
    $inc: { storageUsedBytes: -(doc.sizeBytes || 0) },
  });
  await User.updateOne({ _id: req.user._id, storageUsedBytes: { $lt: 0 } }, { storageUsedBytes: 0 });

  await logAudit({
    ownerId: req.user._id,
    action: 'DOCUMENT_DELETED_PERMANENTLY',
    resourceType: 'document',
    resourceId: doc._id,
    req,
  });

  res.json({ success: true, message: 'Document permanently deleted from GridFS.' });
});

export const verifyDocumentIntegrity = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, ownerId: req.user._id });
  if (!doc) {
    throw new AppError('Document not found.', 404, 'DOCUMENT_NOT_FOUND');
  }

  const currentHash = await computeGridFSFileSha256(doc.gridfsFileId);
  let status = 'unavailable';
  let message = 'Stored file bytes are unavailable for verification.';

  if (currentHash) {
    const matches = safeCompareHex(currentHash, doc.sha256Hash);
    status = matches ? 'match' : 'mismatch';
    message = matches
      ? 'File matches stored version (SHA-256 verified).'
      : 'File does not match stored SHA-256 hash!';
  }

  doc.lastVerifiedAt = new Date();
  doc.lastVerificationStatus = status;
  await doc.save();

  await logAudit({
    ownerId: req.user._id,
    action: 'DOCUMENT_INTEGRITY_VERIFIED',
    resourceType: 'document',
    resourceId: doc._id,
    req,
    metadata: { status },
  });

  res.json({
    success: true,
    verification: {
      status,
      message,
      storedHash: doc.sha256Hash,
      computedHash: currentHash,
      verifiedAt: doc.lastVerifiedAt,
      disclaimer:
        'SHA-256 verification confirms byte-level consistency with the originally uploaded file in ProofNest. It does not independently certify legal authenticity.',
    },
  });
});

export const listBeforeAfterComparisons = asyncHandler(async (req, res) => {
  const { recordId } = req.query;
  const filter = {
    ownerId: req.user._id,
    isTrashed: false,
    pairRole: { $in: ['before', 'after'] },
  };
  if (recordId) filter.recordId = recordId;

  const docs = await Document.find(filter)
    .populate('recordId', 'title category')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, items: docs });
});
