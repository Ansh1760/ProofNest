import mongoose from 'mongoose';

export const RECORD_CATEGORIES = ['electronics', 'rental', 'repair', 'other'];

const recordSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: String,
      enum: RECORD_CATEGORIES,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 4000,
      default: '',
    },
    tags: {
      type: [String],
      default: [],
      index: true,
    },
    // Category-specific structured details validated via Zod per category
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    // Normalized key dates for fast filtering, sorting & dashboard display
    primaryDate: {
      type: Date,
      default: null,
      index: true,
    },
    expiryDate: {
      type: Date,
      default: null,
      index: true,
    },
    amount: {
      type: Number,
      default: null,
      min: 0,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    isTrashed: {
      type: Boolean,
      default: false,
      index: true,
    },
    trashedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

recordSchema.index({ ownerId: 1, category: 1, isTrashed: 1, createdAt: -1 });
recordSchema.index({ ownerId: 1, title: 'text', notes: 'text', tags: 'text' });

export const Record = mongoose.model('Record', recordSchema);
