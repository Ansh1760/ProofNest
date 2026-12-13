import { Dispute } from '../models/Dispute.js';
import { Record } from '../models/Record.js';
import { Document } from '../models/Document.js';
import { TimelineEvent } from '../models/TimelineEvent.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateEvidenceCompleteness } from '../services/completenessService.js';
import { generateComplaintDraft } from '../services/aiComplaintService.js';
import { buildEvidenceReportPDF } from '../services/pdfReportService.js';
import { logAudit } from '../services/auditService.js';

export const listDisputes = asyncHandler(async (req, res) => {
  const { status, category, search } = req.query;
  const filter = { ownerId: req.user._id };

  if (status && status !== 'all') filter.status = status;
  if (category && category !== 'all') filter.category = category;
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { counterparty: regex }, { problemDescription: regex }];
  }

  const disputes = await Dispute.find(filter)
    .populate('recordId', 'title category')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, disputes });
});

export const getDispute = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findOne({ _id: req.params.id, ownerId: req.user._id })
    .populate('recordId')
    .lean();

  if (!dispute) {
    throw new AppError('Dispute not found.', 404, 'DISPUTE_NOT_FOUND');
  }

  const [recordDocs, timelineEvents] = await Promise.all([
    Document.find({
      ownerId: req.user._id,
      recordId: dispute.recordId?._id || dispute.recordId,
      isTrashed: false,
    })
      .sort({ createdAt: -1 })
      .lean(),
    TimelineEvent.find({ ownerId: req.user._id, disputeId: dispute._id })
      .sort({ eventDate: 1, createdAt: 1 })
      .lean(),
  ]);

  const completeness = calculateEvidenceCompleteness(
    dispute.category,
    recordDocs,
    timelineEvents
  );

  res.json({
    success: true,
    dispute,
    documents: recordDocs,
    timelineEvents,
    completeness,
  });
});

export const createDispute = asyncHandler(async (req, res) => {
  const {
    recordId,
    title,
    category,
    counterparty,
    disputedAmount,
    problemDescription,
    expectedResolution,
    supportingDocumentIds,
    notes,
  } = req.body;

  const record = await Record.findOne({ _id: recordId, ownerId: req.user._id });
  if (!record) {
    throw new AppError('Related record not found.', 404, 'RECORD_NOT_FOUND');
  }

  const dispute = await Dispute.create({
    ownerId: req.user._id,
    recordId: record._id,
    title,
    category,
    counterparty,
    disputedAmount,
    problemDescription,
    expectedResolution,
    supportingDocumentIds,
    notes,
  });

  await TimelineEvent.create({
    ownerId: req.user._id,
    disputeId: dispute._id,
    title: 'Dispute opened',
    description: `Dispute created against ${counterparty}.`,
    eventType: 'status_change',
    eventDate: new Date(),
  });

  await logAudit({
    ownerId: req.user._id,
    action: 'DISPUTE_CREATED',
    resourceType: 'dispute',
    resourceId: dispute._id,
    req,
  });

  res.status(201).json({
    success: true,
    message: 'Dispute created successfully.',
    dispute,
  });
});

export const updateDispute = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findOne({ _id: req.params.id, ownerId: req.user._id });
  if (!dispute) {
    throw new AppError('Dispute not found.', 404, 'DISPUTE_NOT_FOUND');
  }

  const prevStatus = dispute.status;
  Object.assign(dispute, req.body);
  await dispute.save();

  if (req.body.status && req.body.status !== prevStatus) {
    await TimelineEvent.create({
      ownerId: req.user._id,
      disputeId: dispute._id,
      title: `Status updated to ${req.body.status.replace('_', ' ')}`,
      description: `Changed from ${prevStatus.replace('_', ' ')} to ${req.body.status.replace('_', ' ')}.`,
      eventType: 'status_change',
      eventDate: new Date(),
    });
  }

  res.json({ success: true, message: 'Dispute updated.', dispute });
});

export const deleteDispute = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findOneAndDelete({ _id: req.params.id, ownerId: req.user._id });
  if (!dispute) {
    throw new AppError('Dispute not found.', 404, 'DISPUTE_NOT_FOUND');
  }

  await TimelineEvent.deleteMany({ ownerId: req.user._id, disputeId: dispute._id });
  res.json({ success: true, message: 'Dispute deleted.' });
});

export const addTimelineEvent = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findOne({ _id: req.params.id, ownerId: req.user._id });
  if (!dispute) {
    throw new AppError('Dispute not found.', 404, 'DISPUTE_NOT_FOUND');
  }

  const event = await TimelineEvent.create({
    ownerId: req.user._id,
    disputeId: dispute._id,
    title: req.body.title,
    description: req.body.description,
    eventType: req.body.eventType,
    eventDate: new Date(req.body.eventDate),
    documentIds: req.body.documentIds || [],
    changeHistory: [{ summary: 'Event created' }],
  });

  res.status(201).json({ success: true, message: 'Timeline event added.', event });
});

export const deleteTimelineEvent = asyncHandler(async (req, res) => {
  const deleted = await TimelineEvent.findOneAndDelete({
    _id: req.params.eventId,
    disputeId: req.params.id,
    ownerId: req.user._id,
  });
  if (!deleted) {
    throw new AppError('Timeline event not found.', 404, 'TIMELINE_EVENT_NOT_FOUND');
  }
  res.json({ success: true, message: 'Timeline event removed.' });
});

export const generateDisputeComplaint = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findOne({ _id: req.params.id, ownerId: req.user._id });
  if (!dispute) {
    throw new AppError('Dispute not found.', 404, 'DISPUTE_NOT_FOUND');
  }

  const record = await Record.findOne({ _id: dispute.recordId, ownerId: req.user._id }).lean();
  const { templateType, tone, includePersonalDetails } = req.body;

  const draft = await generateComplaintDraft({
    dispute,
    record,
    templateType,
    tone,
    userName: req.user.name,
    includePersonalDetails,
  });

  dispute.aiDrafts.push({
    templateType,
    tone,
    subject: draft.subject,
    body: draft.body,
    source: draft.source,
  });
  await dispute.save();

  await logAudit({
    ownerId: req.user._id,
    action: 'AI_COMPLAINT_GENERATED',
    resourceType: 'dispute',
    resourceId: dispute._id,
    req,
    metadata: { templateType, tone, source: draft.source },
  });

  res.json({
    success: true,
    draft: dispute.aiDrafts[dispute.aiDrafts.length - 1],
  });
});

export const downloadEvidenceReportPDF = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findOne({ _id: req.params.id, ownerId: req.user._id }).lean();
  if (!dispute) {
    throw new AppError('Dispute not found.', 404, 'DISPUTE_NOT_FOUND');
  }

  const includeHashes = req.query.includeHashes !== 'false';
  const includeUserDetails = req.query.includeUserDetails !== 'false';

  const [record, documents, timelineEvents] = await Promise.all([
    Record.findOne({ _id: dispute.recordId, ownerId: req.user._id }).lean(),
    Document.find({ ownerId: req.user._id, recordId: dispute.recordId, isTrashed: false })
      .sort({ createdAt: 1 })
      .lean(),
    TimelineEvent.find({ ownerId: req.user._id, disputeId: dispute._id })
      .sort({ eventDate: 1 })
      .lean(),
  ]);

  const completeness = calculateEvidenceCompleteness(dispute.category, documents, timelineEvents);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="proofnest-evidence-report-${dispute._id}.pdf"`
  );

  const pdfDoc = buildEvidenceReportPDF({
    dispute,
    record,
    documents,
    timelineEvents,
    completeness,
    user: req.user,
    options: { includeHashes, includeUserDetails },
  });

  pdfDoc.pipe(res);

  await logAudit({
    ownerId: req.user._id,
    action: 'PDF_REPORT_GENERATED',
    resourceType: 'dispute',
    resourceId: dispute._id,
    req,
  });
});
