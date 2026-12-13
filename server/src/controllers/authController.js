import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { Record } from '../models/Record.js';
import { Document } from '../models/Document.js';
import { Dispute } from '../models/Dispute.js';
import { TimelineEvent } from '../models/TimelineEvent.js';
import { Reminder } from '../models/Reminder.js';
import { Notification } from '../models/Notification.js';
import { SharedLink } from '../models/SharedLink.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateRandomToken, sha256String } from '../utils/crypto.js';
import { sendEmail, isSmtpConfigured } from '../services/emailService.js';
import { logAudit } from '../services/auditService.js';
import { deleteGridFSFile } from '../services/gridfsService.js';

function getCookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/',
    maxAge: maxAgeMs,
  };
}

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      tv: user.tokenVersion,
    },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );
}

async function issueAuthSession({ user, res, req, familyId = null }) {
  const accessToken = signAccessToken(user);
  const rawRefresh = generateRandomToken(40);
  const tokenHash = sha256String(rawRefresh);
  const activeFamilyId = familyId || generateRandomToken(16);
  const refreshMaxAgeMs = env.jwtRefreshExpiresDays * 24 * 60 * 60 * 1000;

  await RefreshToken.create({
    userId: user._id,
    tokenHash,
    familyId: activeFamilyId,
    expiresAt: new Date(Date.now() + refreshMaxAgeMs),
    userAgent: req.get('user-agent')?.slice(0, 250) || '',
    ipAddress: req.ip || '',
  });

  res.cookie('pn_access', accessToken, getCookieOptions(15 * 60 * 1000));
  res.cookie('pn_refresh', rawRefresh, getCookieOptions(refreshMaxAgeMs));
}

function clearAuthCookies(res) {
  const opts = {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/',
  };
  res.clearCookie('pn_access', opts);
  res.clearCookie('pn_refresh', opts);
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  const rawVerifyToken = generateRandomToken(32);

  const user = await User.create({
    name,
    email,
    passwordHash,
    storageQuotaBytes: env.defaultUserStorageQuotaBytes,
    emailVerificationTokenHash: sha256String(rawVerifyToken),
    emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const verifyUrl = `${String(env.clientUrl || 'http://localhost:5173').replace(/\/+$/, '')}/verify-email?token=${rawVerifyToken}`;
  try {
    await sendEmail({
      to: user.email,
      subject: 'Verify your ProofNest email address',
      text: `Welcome to ProofNest! Verify your email by visiting: ${verifyUrl}`,
      html: `<p>Welcome to <strong>ProofNest</strong>!</p><p>Please verify your email address by clicking <a href="${verifyUrl}">Verify Email</a>.</p>`,
    });
  } catch {
    // Account creation still succeeds; user can resend verification later if SMTP timed out
  }

  await issueAuthSession({ user, res, req });
  await logAudit({ ownerId: user._id, action: 'AUTH_REGISTER', resourceType: 'user', resourceId: user._id, req });

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    user: user.toSafeJSON(),
    ...(!env.isProd && !isSmtpConfigured() ? { devVerificationToken: rawVerifyToken } : {}),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    await logAudit({ ownerId: user._id, action: 'AUTH_LOGIN_FAILED', resourceType: 'user', resourceId: user._id, req });
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  await issueAuthSession({ user, res, req });
  await logAudit({ ownerId: user._id, action: 'AUTH_LOGIN', resourceType: 'user', resourceId: user._id, req });

  res.json({
    success: true,
    message: 'Logged in successfully.',
    user: user.toSafeJSON(),
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawRefresh = req.cookies?.pn_refresh;
  if (!rawRefresh) {
    throw new AppError('Refresh token missing.', 401, 'NO_REFRESH_TOKEN');
  }

  const tokenHash = sha256String(rawRefresh);
  const stored = await RefreshToken.findOne({ tokenHash });

  if (!stored) {
    clearAuthCookies(res);
    throw new AppError('Invalid refresh token.', 401, 'INVALID_REFRESH_TOKEN');
  }

  // Reuse detection: if a revoked token is presented, revoke the entire token family
  if (stored.isRevoked) {
    await RefreshToken.updateMany(
      { familyId: stored.familyId, isRevoked: false },
      { isRevoked: true, revokedAt: new Date() }
    );
    clearAuthCookies(res);
    throw new AppError('Refresh token reuse detected. Please log in again.', 401, 'TOKEN_REUSE_DETECTED');
  }

  if (stored.expiresAt < new Date()) {
    clearAuthCookies(res);
    throw new AppError('Refresh token expired.', 401, 'REFRESH_EXPIRED');
  }

  const user = await User.findById(stored.userId);
  if (!user) {
    clearAuthCookies(res);
    throw new AppError('Account not found.', 401, 'UNAUTHORIZED');
  }

  // Rotate token
  const rawNewRefresh = generateRandomToken(40);
  const newTokenHash = sha256String(rawNewRefresh);
  const refreshMaxAgeMs = env.jwtRefreshExpiresDays * 24 * 60 * 60 * 1000;

  stored.isRevoked = true;
  stored.revokedAt = new Date();
  stored.replacedByTokenHash = newTokenHash;
  await stored.save();

  await RefreshToken.create({
    userId: user._id,
    tokenHash: newTokenHash,
    familyId: stored.familyId,
    expiresAt: new Date(Date.now() + refreshMaxAgeMs),
    userAgent: req.get('user-agent')?.slice(0, 250) || '',
    ipAddress: req.ip || '',
  });

  const accessToken = signAccessToken(user);
  res.cookie('pn_access', accessToken, getCookieOptions(15 * 60 * 1000));
  res.cookie('pn_refresh', rawNewRefresh, getCookieOptions(refreshMaxAgeMs));

  res.json({
    success: true,
    user: user.toSafeJSON(),
  });
});

export const logout = asyncHandler(async (req, res) => {
  const rawRefresh = req.cookies?.pn_refresh;
  if (rawRefresh) {
    const tokenHash = sha256String(rawRefresh);
    await RefreshToken.findOneAndUpdate(
      { tokenHash, isRevoked: false },
      { isRevoked: true, revokedAt: new Date() }
    );
  }
  clearAuthCookies(res);
  res.json({ success: true, message: 'Logged out successfully.' });
});

export const logoutAllDevices = asyncHandler(async (req, res) => {
  req.user.tokenVersion += 1;
  await req.user.save();

  await RefreshToken.updateMany(
    { userId: req.user._id, isRevoked: false },
    { isRevoked: true, revokedAt: new Date() }
  );

  clearAuthCookies(res);
  await logAudit({
    ownerId: req.user._id,
    action: 'AUTH_LOGOUT_ALL',
    resourceType: 'user',
    resourceId: req.user._id,
    req,
  });

  res.json({ success: true, message: 'Logged out from all devices.' });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;
  const tokenHash = sha256String(token);

  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');

  if (!user) {
    throw new AppError('Verification token is invalid or expired.', 400, 'INVALID_VERIFICATION_TOKEN');
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpiresAt = undefined;
  await user.save();

  await logAudit({
    ownerId: user._id,
    action: 'AUTH_EMAIL_VERIFIED',
    resourceType: 'user',
    resourceId: user._id,
    req,
  });

  res.json({
    success: true,
    message: 'Email address verified successfully.',
    user: user.toSafeJSON(),
  });
});

export const resendVerification = asyncHandler(async (req, res) => {
  if (req.user.isEmailVerified) {
    return res.json({ success: true, message: 'Email is already verified.' });
  }

  const rawVerifyToken = generateRandomToken(32);
  req.user.emailVerificationTokenHash = sha256String(rawVerifyToken);
  req.user.emailVerificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await req.user.save();

  const verifyUrl = `${env.clientUrl}/verify-email?token=${rawVerifyToken}`;
  await sendEmail({
    to: req.user.email,
    subject: 'Verify your ProofNest email address',
    text: `Verify your ProofNest email by visiting: ${verifyUrl}`,
    html: `<p>Verify your ProofNest email by clicking <a href="${verifyUrl}">Verify Email</a>.</p>`,
  });

  res.json({
    success: true,
    message: 'Verification email sent.',
    ...(!env.isProd && !isSmtpConfigured() ? { devVerificationToken: rawVerifyToken } : {}),
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  let devResetToken = null;
  if (user) {
    const rawResetToken = generateRandomToken(32);
    user.passwordResetTokenHash = sha256String(rawResetToken);
    user.passwordResetExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    await user.save();

    const baseClientUrl = String(env.clientUrl || 'http://localhost:5173').replace(/\/+$/, '');
    const resetUrl = `${baseClientUrl}/reset-password?token=${rawResetToken}`;
    try {
      await sendEmail({
        to: user.email,
        subject: 'Reset your ProofNest password',
        text: `You requested a password reset for your ProofNest account.\n\nReset your password using this link (valid for 15 minutes):\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
        html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e4e4e7; border-radius: 12px; background: #ffffff;">
          <h2 style="margin: 0 0 12px; color: #18181b; font-size: 18px;">Reset your ProofNest password</h2>
          <p style="margin: 0 0 20px; color: #52525b; font-size: 14px; line-height: 1.5;">
            We received a request to reset the password for your ProofNest account. This link expires in <strong>15 minutes</strong>.
          </p>
          <p style="margin: 0 0 24px;">
            <a href="${resetUrl}" style="display: inline-block; background-color: #5E6AD2; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 11px 20px; border-radius: 10px;">
              Reset Password
            </a>
          </p>
          <p style="margin: 0 0 8px; color: #71717a; font-size: 12px;">
            If the button above does not work, copy and paste this link into your browser:
          </p>
          <p style="margin: 0 0 16px; word-break: break-all; font-size: 12px;">
            <a href="${resetUrl}" style="color: #5E6AD2;">${resetUrl}</a>
          </p>
          <p style="margin: 0; color: #a1a1aa; font-size: 11px;">
            If you did not request a password reset, you can safely ignore this email.
          </p>
        </div>
      `,
      });
    } catch {
      throw new AppError(
        'Unable to send password reset email right now. Please try again shortly.',
        503,
        'EMAIL_DELIVERY_FAILED'
      );
    }

    await logAudit({
      ownerId: user._id,
      action: 'AUTH_PASSWORD_RESET_REQUESTED',
      resourceType: 'user',
      resourceId: user._id,
      req,
    });

    if (!env.isProd && !isSmtpConfigured()) {
      devResetToken = rawResetToken;
    }
  }

  res.json({
    success: true,
    message: 'If an account with that email exists, a password reset link has been sent.',
    ...(devResetToken ? { devResetToken } : {}),
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const tokenHash = sha256String(token);

  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpiresAt +passwordHash');

  if (!user) {
    throw new AppError('Password reset token is invalid or expired.', 400, 'INVALID_RESET_TOKEN');
  }

  user.passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  user.tokenVersion += 1;
  await user.save();

  await RefreshToken.updateMany(
    { userId: user._id, isRevoked: false },
    { isRevoked: true, revokedAt: new Date() }
  );

  clearAuthCookies(res);
  await logAudit({
    ownerId: user._id,
    action: 'AUTH_PASSWORD_RESET_COMPLETED',
    resourceType: 'user',
    resourceId: user._id,
    req,
  });

  res.json({
    success: true,
    message: 'Password reset successful. Please log in with your new password.',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});

/**
 * Public session check used by the frontend on initial load.
 * Never returns 401 when unauthenticated, preventing noisy "Refresh token missing" errors on public routes.
 */
export const getSession = asyncHandler(async (req, res) => {
  const accessToken = req.cookies?.pn_access;
  if (accessToken) {
    try {
      const decoded = jwt.verify(accessToken, env.jwtAccessSecret);
      const user = await User.findById(decoded.sub);
      if (user && decoded.tv === user.tokenVersion) {
        return res.json({ success: true, authenticated: true, user: user.toSafeJSON() });
      }
    } catch {
      // Fall through to refresh cookie check
    }
  }

  const rawRefresh = req.cookies?.pn_refresh;
  if (!rawRefresh) {
    return res.json({ success: true, authenticated: false, user: null });
  }

  const tokenHash = sha256String(rawRefresh);
  const stored = await RefreshToken.findOne({ tokenHash });
  if (!stored || stored.isRevoked || stored.expiresAt < new Date()) {
    clearAuthCookies(res);
    return res.json({ success: true, authenticated: false, user: null });
  }

  const user = await User.findById(stored.userId);
  if (!user) {
    clearAuthCookies(res);
    return res.json({ success: true, authenticated: false, user: null });
  }

  // Rotate refresh token silently for valid session
  const rawNewRefresh = generateRandomToken(40);
  const newTokenHash = sha256String(rawNewRefresh);
  const refreshMaxAgeMs = env.jwtRefreshExpiresDays * 24 * 60 * 60 * 1000;

  stored.isRevoked = true;
  stored.revokedAt = new Date();
  stored.replacedByTokenHash = newTokenHash;
  await stored.save();

  await RefreshToken.create({
    userId: user._id,
    tokenHash: newTokenHash,
    familyId: stored.familyId,
    expiresAt: new Date(Date.now() + refreshMaxAgeMs),
    userAgent: req.get('user-agent')?.slice(0, 250) || '',
    ipAddress: req.ip || '',
  });

  res.cookie('pn_access', signAccessToken(user), getCookieOptions(15 * 60 * 1000));
  res.cookie('pn_refresh', rawNewRefresh, getCookieOptions(refreshMaxAgeMs));

  return res.json({ success: true, authenticated: true, user: user.toSafeJSON() });
});

export const updateMe = asyncHandler(async (req, res) => {
  const { name, aiConsentGiven, notificationPreferences } = req.body;

  if (typeof name === 'string') req.user.name = name;
  if (typeof aiConsentGiven === 'boolean') req.user.aiConsentGiven = aiConsentGiven;
  if (notificationPreferences) {
    req.user.notificationPreferences = {
      ...req.user.notificationPreferences.toObject(),
      ...notificationPreferences,
    };
  }

  await req.user.save();
  res.json({
    success: true,
    message: 'Profile updated.',
    user: req.user.toSafeJSON(),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 400, 'INVALID_CURRENT_PASSWORD');
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);
  user.tokenVersion += 1;
  await user.save();

  await RefreshToken.updateMany(
    { userId: user._id, isRevoked: false },
    { isRevoked: true, revokedAt: new Date() }
  );

  await issueAuthSession({ user, res, req });
  await logAudit({
    ownerId: user._id,
    action: 'AUTH_PASSWORD_CHANGED',
    resourceType: 'user',
    resourceId: user._id,
    req,
  });

  res.json({
    success: true,
    message: 'Password changed successfully.',
  });
});

export const exportUserData = asyncHandler(async (req, res) => {
  const ownerId = req.user._id;
  const [records, documents, disputes, timelineEvents, reminders, notifications, sharedLinks] =
    await Promise.all([
      Record.find({ ownerId }).lean(),
      Document.find({ ownerId }).lean(),
      Dispute.find({ ownerId }).lean(),
      TimelineEvent.find({ ownerId }).lean(),
      Reminder.find({ ownerId }).lean(),
      Notification.find({ ownerId }).lean(),
      SharedLink.find({ ownerId }).lean(),
    ]);

  await logAudit({
    ownerId,
    action: 'USER_DATA_EXPORTED',
    resourceType: 'user',
    resourceId: ownerId,
    req,
  });

  res.setHeader('Content-Disposition', 'attachment; filename="proofnest-data-export.json"');
  res.json({
    exportedAt: new Date().toISOString(),
    user: req.user.toSafeJSON(),
    records,
    documents,
    disputes,
    timelineEvents,
    reminders,
    notifications,
    sharedLinks,
  });
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const ownerId = req.user._id;
  const docs = await Document.find({ ownerId }).select('gridfsFileId').lean();

  for (const doc of docs) {
    await deleteGridFSFile(doc.gridfsFileId);
  }

  await Promise.all([
    Document.deleteMany({ ownerId }),
    Record.deleteMany({ ownerId }),
    Dispute.deleteMany({ ownerId }),
    TimelineEvent.deleteMany({ ownerId }),
    Reminder.deleteMany({ ownerId }),
    Notification.deleteMany({ ownerId }),
    SharedLink.deleteMany({ ownerId }),
    RefreshToken.deleteMany({ userId: ownerId }),
    User.deleteOne({ _id: ownerId }),
  ]);

  clearAuthCookies(res);
  res.json({
    success: true,
    message: 'Your account and all associated records and files have been permanently deleted.',
  });
});
