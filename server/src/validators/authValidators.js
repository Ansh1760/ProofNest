import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password cannot exceed 128 characters.')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter.')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter.')
  .regex(/[0-9]/, 'Password must contain at least one number.');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Valid email address is required.').toLowerCase(),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(10, 'Verification token is required.'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email address is required.').toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'Reset token is required.'),
  password: passwordSchema,
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  aiConsentGiven: z.boolean().optional(),
  notificationPreferences: z
    .object({
      inAppEnabled: z.boolean().optional(),
      emailEnabled: z.boolean().optional(),
      defaultLeadDays: z.array(z.number().int().min(0).max(90)).max(10).optional(),
    })
    .optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: passwordSchema,
});
