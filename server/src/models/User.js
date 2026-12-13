import mongoose from 'mongoose';

const notificationPrefsSchema = new mongoose.Schema(
  {
    inAppEnabled: { type: Boolean, default: true },
    emailEnabled: { type: Boolean, default: true },
    defaultLeadDays: {
      type: [Number],
      default: [30, 15, 7, 1, 0],
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationTokenHash: {
      type: String,
      select: false,
    },
    emailVerificationExpiresAt: {
      type: Date,
      select: false,
    },
    passwordResetTokenHash: {
      type: String,
      select: false,
    },
    passwordResetExpiresAt: {
      type: Date,
      select: false,
    },
    storageUsedBytes: {
      type: Number,
      default: 0,
      min: 0,
    },
    storageQuotaBytes: {
      type: Number,
      default: 50 * 1024 * 1024, // 50 MB default
    },
    notificationPreferences: {
      type: notificationPrefsSchema,
      default: () => ({}),
    },
    aiConsentGiven: {
      type: Boolean,
      default: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    isEmailVerified: this.isEmailVerified,
    storageUsedBytes: this.storageUsedBytes,
    storageQuotaBytes: this.storageQuotaBytes,
    notificationPreferences: this.notificationPreferences,
    aiConsentGiven: this.aiConsentGiven,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User = mongoose.model('User', userSchema);
