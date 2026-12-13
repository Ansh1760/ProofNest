import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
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
    gridfsFileId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      unique: true,
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    mimeType: {
      type: String,
      required: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },
    sha256Hash: {
      type: String,
      required: true,
      index: true,
    },
    documentType: {
      type: String,
      trim: true,
      default: 'supporting_document',
      maxlength: 60,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    tags: {
      type: [String],
      default: [],
    },
    // Before-and-after photo comparison metadata
    pairGroupId: {
      type: String,
      default: null,
      index: true,
    },
    pairRole: {
      type: String,
      enum: ['before', 'after', null],
      default: null,
    },
    userCaptureDate: {
      type: Date,
      default: null,
    },
    // OCR extracted data (user-reviewed)
    ocrText: {
      type: String,
      default: '',
    },
    ocrExtracted: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    lastVerifiedAt: {
      type: Date,
      default: null,
    },
    lastVerificationStatus: {
      type: String,
      enum: ['match', 'mismatch', 'unavailable', null],
      default: null,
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

documentSchema.index({ ownerId: 1, recordId: 1, isTrashed: 1, createdAt: -1 });
documentSchema.index({ ownerId: 1, displayName: 'text', description: 'text', tags: 'text' });

export const Document = mongoose.model('Document', documentSchema);
