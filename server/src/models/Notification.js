import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reminderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Reminder',
      default: null,
    },
    recordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Record',
      default: null,
    },
    disputeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dispute',
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 600,
    },
    type: {
      type: String,
      enum: ['reminder', 'system', 'security', 'dispute'],
      default: 'reminder',
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
    emailSent: {
      type: Boolean,
      default: false,
    },
    // Idempotency key (e.g., `${reminderId}:${leadDay}`) so restarts never duplicate alerts
    uniqueKey: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index(
  { ownerId: 1, uniqueKey: 1 },
  { unique: true, partialFilterExpression: { uniqueKey: { $type: 'string' } } }
);
notificationSchema.index({ ownerId: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
