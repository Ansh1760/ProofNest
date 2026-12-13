import { Router } from 'express';
import { getDashboardSummary, globalSearch } from '../controllers/dashboardController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/dashboard', requireAuth, getDashboardSummary);
router.get('/search', requireAuth, globalSearch);

export default router;
