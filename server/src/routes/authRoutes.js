import { Router } from 'express';
import {
  register,
  login,
  refresh,
  logout,
  logoutAllDevices,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  getSession,
  getMe,
  updateMe,
  changePassword,
  exportUserData,
  deleteAccount,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
  changePasswordSchema,
} from '../validators/authValidators.js';

const router = Router();

router.post('/register', authLimiter, validate({ body: registerSchema }), register);
router.post('/login', authLimiter, validate({ body: loginSchema }), login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.post('/logout-all', requireAuth, logoutAllDevices);

router.post('/verify-email', authLimiter, validate({ body: verifyEmailSchema }), verifyEmail);
router.post('/resend-verification', requireAuth, resendVerification);
router.post('/forgot-password', authLimiter, validate({ body: forgotPasswordSchema }), forgotPassword);
router.post('/reset-password', authLimiter, validate({ body: resetPasswordSchema }), resetPassword);

router.get('/session', getSession);
router.get('/me', requireAuth, getMe);
router.patch('/me', requireAuth, validate({ body: updateProfileSchema }), updateMe);
router.post('/change-password', requireAuth, validate({ body: changePasswordSchema }), changePassword);
router.get('/export', requireAuth, exportUserData);
router.delete('/me', requireAuth, deleteAccount);

export default router;
