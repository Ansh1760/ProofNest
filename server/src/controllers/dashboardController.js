import { Record } from '../models/Record.js';
import { Document } from '../models/Document.js';
import { Dispute } from '../models/Dispute.js';
import { Reminder } from '../models/Reminder.js';
import { Notification } from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const ownerId = req.user._id;
  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const [
    totalRecords,
    activeWarranties,
    activeDisputes,
    upcomingRemindersCount,
    unreadNotificationsCount,
    categoryAggregation,
    recentRecords,
    recentDocuments,
    upcomingReminders,
  ] = await Promise.all([
    Record.countDocuments({ ownerId, isTrashed: false, isArchived: false }),
    Record.countDocuments({
      ownerId,
      isTrashed: false,
      category: { $in: ['electronics', 'repair'] },
      expiryDate: { $gte: now },
    }),
    Dispute.countDocuments({
      ownerId,
      status: { $in: ['open', 'in_progress', 'awaiting_response'] },
    }),
    Reminder.countDocuments({
      ownerId,
      status: 'active',
      dueDate: { $gte: now, $lte: in30Days },
    }),
    Notification.countDocuments({ ownerId, isRead: false }),
    Record.aggregate([
      { $match: { ownerId, isTrashed: false, isArchived: false } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
    Record.find({ ownerId, isTrashed: false, isArchived: false })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Document.find({ ownerId, isTrashed: false })
      .populate('recordId', 'title category')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Reminder.find({ ownerId, status: 'active' })
      .populate('recordId', 'title category')
      .sort({ dueDate: 1 })
      .limit(5)
      .lean(),
  ]);

  const categoryCounts = {
    electronics: 0,
    rental: 0,
    repair: 0,
    other: 0,
  };
  for (const row of categoryAggregation) {
    if (row._id in categoryCounts) {
      categoryCounts[row._id] = row.count;
    }
  }

  res.json({
    success: true,
    stats: {
      totalRecords,
      activeWarranties,
      activeDisputes,
      upcomingReminders: upcomingRemindersCount,
      unreadNotifications: unreadNotificationsCount,
      storageUsedBytes: req.user.storageUsedBytes || 0,
      storageQuotaBytes: req.user.storageQuotaBytes || 50 * 1024 * 1024,
    },
    categoryCounts,
    recentRecords,
    recentDocuments,
    upcomingReminders,
  });
});

export const globalSearch = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.json({ success: true, records: [], documents: [], disputes: [] });
  }

  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const ownerId = req.user._id;

  const [records, documents, disputes] = await Promise.all([
    Record.find({
      ownerId,
      isTrashed: false,
      $or: [{ title: regex }, { notes: regex }, { tags: regex }, { category: regex }],
    })
      .sort({ updatedAt: -1 })
      .limit(10)
      .lean(),
    Document.find({
      ownerId,
      isTrashed: false,
      $or: [{ displayName: regex }, { description: regex }, { tags: regex }, { documentType: regex }],
    })
      .populate('recordId', 'title category')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    Dispute.find({
      ownerId,
      $or: [{ title: regex }, { counterparty: regex }, { problemDescription: regex }],
    })
      .sort({ updatedAt: -1 })
      .limit(10)
      .lean(),
  ]);

  res.json({ success: true, records, documents, disputes });
});
