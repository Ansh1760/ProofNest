import mongoose from 'mongoose';

export const DISPUTE_STATUSES = ['open', 'in_progress', 'awaiting_response', 'resolved', 'closed'];
export const DISPUTE_CATEGORIES = ['warranty', 'rental', 'repair', 'payment', 'other'];

const aiDraftSchema = new mongoose.Schema(
  {
    templateType: { type: String, required: true },
    tone: { type: String, enum: ['professional', 'polite', 'firm'], default: 'professional' },
    subject: { type: String, default: '' },
    body: { type: String, required: true },
    source: { type: String, enum: ['gemini', 'template_fallback'], required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const disputeSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Record',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    category: {
      type: String,
      enum: DISPUTE_CATEGORIES,
      required: true,
      index: true,
    },
    counterparty: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    disputedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    problemDescription: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    expectedResolution: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: DISPUTE_STATUSES,
      default: 'open',
      index: true,
    },
    supportingDocumentIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Document',
      },
    ],
    notes: {
      type: String,
      trim: true,
      maxlength: 4000,
      default: '',
    },
    aiDrafts: {
      type: [aiDraftSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

disputeSchema.index({ ownerId: 1, status: 1, createdAt: -1 });

export const Dispute = mongoose.model('Dispute', disputeSchema);
