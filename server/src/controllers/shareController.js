import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { SharedLink } from '../models/SharedLink.js';
import { Document } from '../models/Document.js';
import { Record } from '../models/Record.js';
import { Dispute } from '../models/Dispute.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateRandomToken, sha256String } from '../utils/crypto.js';
import { openGridFSDownloadStream } from '../services/gridfsService.js';
import { logAudit } from '../services/auditService.js';
import { env } from '../config/env.js';

export const createShareSchema = z.object({
  resourceType: z.enum(['document', 'record', 'dispute']),
  resourceId: z.string().min(1),
  title: z.string().trim().min(1).max(180).optional(),
  expiresInHours: z.number().int().min(1).max(720).default(72),
  password: z.string().min(4).max(64).optional().nullable(),
  maxDownloads: z.number().int().min(1).max(100).optional().nullable(),
});

export const listShareLinks = asyncHandler(async (req, res) => {
  const links = await SharedLink.find({ ownerId: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, links });
});

export const createShareLink = asyncHandler(async (req, res) => {
  const { resourceType, resourceId, title, expiresInHours, password, maxDownloads } = req.body;

  let resolvedTitle = title;
  if (resourceType === 'document') {
    const doc = await Document.findOne({ _id: resourceId, ownerId: req.user._id, isTrashed: false });
    if (!doc) throw new AppError('Document not found.', 404, 'DOCUMENT_NOT_FOUND');
    resolvedTitle = resolvedTitle || doc.displayName;
  } else if (resourceType === 'record') {
    const rec = await Record.findOne({ _id: resourceId, ownerId: req.user._id, isTrashed: false });
    if (!rec) throw new AppError('Record not found.', 404, 'RECORD_NOT_FOUND');
    resolvedTitle = resolvedTitle || rec.title;
  } else {
    const disp = await Dispute.findOne({ _id: resourceId, ownerId: req.user._id });
    if (!disp) throw new AppError('Dispute not found.', 404, 'DISPUTE_NOT_FOUND');
    resolvedTitle = resolvedTitle || disp.title;
  }

  const rawToken = generateRandomToken(24);
  const tokenHash = sha256String(rawToken);
  const passwordHash = password ? await bcrypt.hash(password, env.bcryptRounds) : null;
  const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);

  const link = await SharedLink.create({
    ownerId: req.user._id,
    tokenHash,
    resourceType,
    resourceId,
    title: resolvedTitle,
    expiresAt,
    passwordHash,
    maxDownloads: maxDownloads || null,
  });

  await logAudit({
    ownerId: req.user._id,
    action: 'SHARE_LINK_CREATED',
    resourceType,
    resourceId,
    req,
    metadata: { linkId: link._id, expiresAt, hasPassword: Boolean(passwordHash) },
  });

  res.status(201).json({
    success: true,
    message: 'Secure share link created.',
    shareUrl: `${env.clientUrl}/shared/${rawToken}`,
    rawToken,
    link: {
      _id: link._id,
      title: link.title,
      resourceType: link.resourceType,
      resourceId: link.resourceId,
      expiresAt: link.expiresAt,
      maxDownloads: link.maxDownloads,
      downloadCount: link.downloadCount,
      hasPassword: Boolean(passwordHash),
      isRevoked: link.isRevoked,
      createdAt: link.createdAt,
    },
  });
});

export const revokeShareLink = asyncHandler(async (req, res) => {
  const link = await SharedLink.findOneAndUpdate(
    { _id: req.params.id, ownerId: req.user._id },
    { isRevoked: true, revokedAt: new Date() },
    { new: true }
  );
  if (!link) throw new AppError('Share link not found.', 404, 'SHARE_LINK_NOT_FOUND');

  await logAudit({
    ownerId: req.user._id,
    action: 'SHARE_LINK_REVOKED',
    resourceType: 'shared_link',
    resourceId: link._id,
    req,
  });

  res.json({ success: true, message: 'Share link revoked.', link });
});

async function resolveActiveLink(rawToken) {
  const tokenHash = sha256String(rawToken);
  const link = await SharedLink.findOne({ tokenHash }).select('+passwordHash');

  if (!link) {
    throw new AppError('Shared link not found.', 404, 'SHARE_NOT_FOUND');
  }
  if (link.isRevoked) {
    throw new AppError('This shared link has been revoked by the owner.', 410, 'SHARE_REVOKED');
  }
  if (link.expiresAt < new Date()) {
    throw new AppError('This shared link has expired.', 410, 'SHARE_EXPIRED');
  }
  return link;
}

async function loadSharedResource(link) {
  if (link.resourceType === 'document') {
    const doc = await Document.findOne({
      _id: link.resourceId,
      ownerId: link.ownerId,
      isTrashed: false,
    })
      .select('displayName mimeType sizeBytes sha256Hash documentType description createdAt')
      .lean();
    if (!doc) throw new AppError('Shared document no longer exists.', 404, 'NOT_FOUND');
    return { document: doc };
  }

  if (link.resourceType === 'record') {
    const record = await Record.findOne({
      _id: link.resourceId,
      ownerId: link.ownerId,
      isTrashed: false,
    })
      .select('title category details primaryDate expiryDate amount notes createdAt')
      .lean();
    if (!record) throw new AppError('Shared record no longer exists.', 404, 'NOT_FOUND');
    const documents = await Document.find({
      ownerId: link.ownerId,
      recordId: record._id,
      isTrashed: false,
    })
      .select('displayName mimeType sizeBytes sha256Hash documentType createdAt')
      .lean();
    return { record, documents };
  }

  const dispute = await Dispute.findOne({ _id: link.resourceId, ownerId: link.ownerId })
    .select('title category counterparty disputedAmount problemDescription expectedResolution status createdAt')
    .lean();
  if (!dispute) throw new AppError('Shared dispute no longer exists.', 404, 'NOT_FOUND');
  return { dispute };
}

export const getPublicSharedResource = asyncHandler(async (req, res) => {
  const link = await resolveActiveLink(req.params.token);

  if (link.passwordHash) {
    return res.json({
      success: true,
      requiresPassword: true,
      title: link.title,
      resourceType: link.resourceType,
      expiresAt: link.expiresAt,
    });
  }

  const payload = await loadSharedResource(link);
  link.accessHistory.push({
    action: 'view',
    ipAddress: req.ip || '',
    userAgent: req.get('user-agent')?.slice(0, 200) || '',
  });
  await link.save();

  res.json({
    success: true,
    requiresPassword: false,
    share: {
      title: link.title,
      resourceType: link.resourceType,
      expiresAt: link.expiresAt,
      maxDownloads: link.maxDownloads,
      downloadCount: link.downloadCount,
    },
    ...payload,
  });
});

export const verifyPublicSharePassword = asyncHandler(async (req, res) => {
  const link = await resolveActiveLink(req.params.token);
  const { password } = req.body;

  if (link.passwordHash) {
    const valid = await bcrypt.compare(String(password || ''), link.passwordHash);
    if (!valid) {
      throw new AppError('Incorrect share link password.', 401, 'INVALID_SHARE_PASSWORD');
    }
  }

  const payload = await loadSharedResource(link);
  link.accessHistory.push({
    action: 'view',
    ipAddress: req.ip || '',
    userAgent: req.get('user-agent')?.slice(0, 200) || '',
  });
  await link.save();

  res.json({
    success: true,
    requiresPassword: false,
    share: {
      title: link.title,
      resourceType: link.resourceType,
      expiresAt: link.expiresAt,
      maxDownloads: link.maxDownloads,
      downloadCount: link.downloadCount,
    },
    ...payload,
  });
});

export const downloadPublicSharedFile = asyncHandler(async (req, res) => {
  const link = await resolveActiveLink(req.params.token);

  if (link.passwordHash) {
    const supplied = req.get('x-share-password') || req.query.password || '';
    const valid = await bcrypt.compare(String(supplied), link.passwordHash);
    if (!valid) {
      throw new AppError('Password required to download this file.', 401, 'INVALID_SHARE_PASSWORD');
    }
  }

  if (link.maxDownloads !== null && link.downloadCount >= link.maxDownloads) {
    throw new AppError('Download limit reached for this shared link.', 410, 'DOWNLOAD_LIMIT_REACHED');
  }

  let targetDocId = link.resourceId;
  if (link.resourceType === 'record' && req.query.documentId) {
    targetDocId = req.query.documentId;
  } else if (link.resourceType !== 'document' && !req.query.documentId) {
    throw new AppError('documentId query parameter is required.', 400, 'MISSING_DOCUMENT_ID');
  }

  const docFilter = {
    _id: targetDocId,
    ownerId: link.ownerId,
    isTrashed: false,
  };
  if (link.resourceType === 'record') {
    docFilter.recordId = link.resourceId;
  }

  const doc = await Document.findOne(docFilter).lean();
  if (!doc) {
    throw new AppError('Document not found for this shared link.', 404, 'DOCUMENT_NOT_FOUND');
  }

  link.downloadCount += 1;
  link.accessHistory.push({
    action: 'download',
    ipAddress: req.ip || '',
    userAgent: req.get('user-agent')?.slice(0, 200) || '',
  });
  await link.save();

  res.setHeader('Content-Type', doc.mimeType);
  res.setHeader('Content-Length', String(doc.sizeBytes));
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${encodeURIComponent(doc.displayName)}"`
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');

  openGridFSDownloadStream(doc.gridfsFileId).pipe(res);
});
