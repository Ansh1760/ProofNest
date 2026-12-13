import mongoose from 'mongoose';

const changeEntrySchema = new mongoose.Schema(
  {
    changedAt: { type: Date, default: Date.now },
    summary: { type: String, required: true },
  },
  { _id: false }
);

const timelineEventSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    disputeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dispute',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    eventType: {
      type: String,
      enum: [
        'incident',
        'payment',
        'complaint_sent',
        'response_received',
        'follow_up',
        'document_added',
        'status_change',
        'resolution',
        'other',
      ],
      default: 'other',
    },
    eventDate: {
      type: Date,
      required: true,
      index: true,
    },
    documentIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Document',
      },
    ],
    changeHistory: {
      type: [changeEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

timelineEventSchema.index({ disputeId: 1, eventDate: 1 });

export const TimelineEvent = mongoose.model('TimelineEvent', timelineEventSchema);
