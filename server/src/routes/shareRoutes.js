import { Router } from 'express';
import {
  listShareLinks,
  createShareLink,
  revokeShareLink,
  getPublicSharedResource,
  verifyPublicSharePassword,
  downloadPublicSharedFile,
  createShareSchema,
} from '../controllers/shareController.js';
import { requireAuth } from '../middleware/auth.js';
import { shareAccessLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';

const router = Router();

// Authenticated share management
router.get('/shares', requireAuth, listShareLinks);
router.post('/shares', requireAuth, validate({ body: createShareSchema }), createShareLink);
router.post('/shares/:id/revoke', requireAuth, revokeShareLink);

// Public read-only shared link access (rate-limited)
router.get('/shared/:token', shareAccessLimiter, getPublicSharedResource);
router.post('/shared/:token/verify', shareAccessLimiter, verifyPublicSharePassword);
router.get('/shared/:token/file', shareAccessLimiter, downloadPublicSharedFile);

export default router;
