import { Record } from '../models/Record.js';
import { Document } from '../models/Document.js';
import { Reminder } from '../models/Reminder.js';
import { Dispute } from '../models/Dispute.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { normalizeRecordFields } from '../validators/recordValidators.js';
import { syncRecordAutoReminders } from '../services/reminderService.js';
import { deleteGridFSFile } from '../services/gridfsService.js';
import { logAudit } from '../services/auditService.js';

export const listRecords = asyncHandler(async (req, res) => {
  const {
    category,
    search,
    warrantyStatus,
    archived = 'false',
    trashed = 'false',
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page = '1',
    limit = '20',
  } = req.query;

  const filter = {
    ownerId: req.user._id,
    isTrashed: trashed === 'true',
  };

  if (trashed !== 'true') {
    filter.isArchived = archived === 'true';
  }

  if (category && category !== 'all') {
    filter.category = category;
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { notes: regex }, { tags: regex }];
  }

  const now = new Date();
  if (warrantyStatus === 'active') {
    filter.expiryDate = { $gte: now };
  } else if (warrantyStatus === 'expired') {
    filter.expiryDate = { $lt: now, $ne: null };
  } else if (warrantyStatus === 'expiring_soon') {
    const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    filter.expiryDate = { $gte: now, $lte: in30Days };
  }

  const allowedSortFields = ['createdAt', 'updatedAt', 'title', 'expiryDate', 'primaryDate', 'amount'];
  const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
  const safeOrder = sortOrder === 'asc' ? 1 : -1;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [records, total] = await Promise.all([
    Record.find(filter)
      .sort({ [safeSortBy]: safeOrder })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Record.countDocuments(filter),
  ]);

  const recordIds = records.map((r) => r._id);
  const docCounts = await Document.aggregate([
    { $match: { ownerId: req.user._id, recordId: { $in: recordIds }, isTrashed: false } },
    { $group: { _id: '$recordId', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(docCounts.map((d) => [String(d._id), d.count]));
  const enriched = records.map((r) => ({
    ...r,
    documentCount: countMap.get(String(r._id)) || 0,
  }));

  res.json({
    success: true,
    records: enriched,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

export const getRecord = asyncHandler(async (req, res) => {
  const record = await Record.findOne({ _id: req.params.id, ownerId: req.user._id }).lean();
  if (!record) {
    throw new AppError('Record not found.', 404, 'RECORD_NOT_FOUND');
  }

  const [documents, reminders, disputes] = await Promise.all([
    Document.find({ ownerId: req.user._id, recordId: record._id, isTrashed: false })
      .sort({ createdAt: -1 })
      .lean(),
    Reminder.find({ ownerId: req.user._id, recordId: record._id }).sort({ dueDate: 1 }).lean(),
    Dispute.find({ ownerId: req.user._id, recordId: record._id }).sort({ createdAt: -1 }).lean(),
  ]);

  res.json({
    success: true,
    record,
    documents,
    reminders,
    disputes,
  });
});

export const createRecord = asyncHandler(async (req, res) => {
  const { category, title, notes, tags, details } = req.body;
  const { parsedDetails, primaryDate, expiryDate, amount } = normalizeRecordFields(
    category,
    details
  );

  const record = await Record.create({
    ownerId: req.user._id,
    category,
    title,
    notes,
    tags: Array.from(new Set(tags.map((t) => t.trim()).filter(Boolean))),
    details: parsedDetails,
    primaryDate,
    expiryDate,
    amount,
  });

  await syncRecordAutoReminders(
    record,
    req.user.notificationPreferences?.defaultLeadDays || [30, 15, 7, 1, 0]
  );

  await logAudit({
    ownerId: req.user._id,
    action: 'RECORD_CREATED',
    resourceType: 'record',
    resourceId: record._id,
    req,
    metadata: { category },
  });

  res.status(201).json({
    success: true,
    message: 'Record created successfully.',
    record,
  });
});

export const updateRecord = asyncHandler(async (req, res) => {
  const record = await Record.findOne({ _id: req.params.id, ownerId: req.user._id });
  if (!record) {
    throw new AppError('Record not found.', 404, 'RECORD_NOT_FOUND');
  }

  const { title, notes, tags, details, isArchived } = req.body;

  if (typeof title === 'string') record.title = title;
  if (typeof notes === 'string') record.notes = notes;
  if (Array.isArray(tags)) {
    record.tags = Array.from(new Set(tags.map((t) => t.trim()).filter(Boolean)));
  }
  if (typeof isArchived === 'boolean') record.isArchived = isArchived;

  if (details) {
    const merged = { ...(record.details || {}), ...details };
    const { parsedDetails, primaryDate, expiryDate, amount } = normalizeRecordFields(
      record.category,
      merged
    );
    record.details = parsedDetails;
    record.primaryDate = primaryDate;
    record.expiryDate = expiryDate;
    record.amount = amount;
    record.markModified('details');
  }

  await record.save();
  await syncRecordAutoReminders(
    record,
    req.user.notificationPreferences?.defaultLeadDays || [30, 15, 7, 1, 0]
  );

  res.json({
    success: true,
    message: 'Record updated successfully.',
    record,
  });
});

export const trashRecord = asyncHandler(async (req, res) => {
  const record = await Record.findOneAndUpdate(
    { _id: req.params.id, ownerId: req.user._id },
    { isTrashed: true, trashedAt: new Date() },
    { new: true }
  );

  if (!record) {
    throw new AppError('Record not found.', 404, 'RECORD_NOT_FOUND');
  }

  res.json({ success: true, message: 'Record moved to trash.', record });
});

export const restoreRecord = asyncHandler(async (req, res) => {
  const record = await Record.findOneAndUpdate(
    { _id: req.params.id, ownerId: req.user._id },
    { isTrashed: false, trashedAt: null },
    { new: true }
  );

  if (!record) {
    throw new AppError('Record not found.', 404, 'RECORD_NOT_FOUND');
  }

  res.json({ success: true, message: 'Record restored from trash.', record });
});

export const deleteRecordPermanently = asyncHandler(async (req, res) => {
  const record = await Record.findOne({ _id: req.params.id, ownerId: req.user._id });
  if (!record) {
    throw new AppError('Record not found.', 404, 'RECORD_NOT_FOUND');
  }

  const docs = await Document.find({ ownerId: req.user._id, recordId: record._id }).lean();
  let freedBytes = 0;

  for (const doc of docs) {
    await deleteGridFSFile(doc.gridfsFileId);
    freedBytes += doc.sizeBytes || 0;
  }

  await Promise.all([
    Document.deleteMany({ ownerId: req.user._id, recordId: record._id }),
    Reminder.deleteMany({ ownerId: req.user._id, recordId: record._id }),
    Record.deleteOne({ _id: record._id, ownerId: req.user._id }),
  ]);

  if (freedBytes > 0) {
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { storageUsedBytes: -freedBytes },
    });
    await User.updateOne({ _id: req.user._id, storageUsedBytes: { $lt: 0 } }, { storageUsedBytes: 0 });
  }

  await logAudit({
    ownerId: req.user._id,
    action: 'RECORD_DELETED_PERMANENTLY',
    resourceType: 'record',
    resourceId: record._id,
    req,
  });

  res.json({
    success: true,
    message: 'Record and its documents permanently deleted.',
  });
});
