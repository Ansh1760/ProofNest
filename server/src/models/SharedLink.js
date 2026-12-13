import mongoose from 'mongoose';

const accessEntrySchema = new mongoose.Schema(
  {
    accessedAt: { type: Date, default: Date.now },
    action: { type: String, enum: ['view', 'download'], default: 'view' },
    ipAddress: { type: String, default: '' },
    userAgent: { type: String, default: '' },
  },
  { _id: false }
);

const sharedLinkSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    resourceType: {
      type: String,
      enum: ['document', 'record', 'dispute'],
      required: true,
    },
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    passwordHash: {
      type: String,
      default: null,
      select: false,
    },
    maxDownloads: {
      type: Number,
      default: null,
      min: 1,
    },
    downloadCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isRevoked: {
      type: Boolean,
      default: false,
      index: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    accessHistory: {
      type: [accessEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export const SharedLink = mongoose.model('SharedLink', sharedLinkSchema);
