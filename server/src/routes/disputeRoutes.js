import { Router } from 'express';
import {
  listDisputes,
  getDispute,
  createDispute,
  updateDispute,
  deleteDispute,
  addTimelineEvent,
  deleteTimelineEvent,
  generateDisputeComplaint,
  downloadEvidenceReportPDF,
} from '../controllers/disputeController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createDisputeSchema,
  updateDisputeSchema,
  timelineEventSchema,
  aiComplaintSchema,
} from '../validators/disputeValidators.js';

const router = Router();
router.use(requireAuth);

router.get('/', listDisputes);
router.post('/', validate({ body: createDisputeSchema }), createDispute);
router.get('/:id', getDispute);
router.patch('/:id', validate({ body: updateDisputeSchema }), updateDispute);
router.delete('/:id', deleteDispute);

router.post('/:id/timeline', validate({ body: timelineEventSchema }), addTimelineEvent);
router.delete('/:id/timeline/:eventId', deleteTimelineEvent);

router.post('/:id/ai-complaint', validate({ body: aiComplaintSchema }), generateDisputeComplaint);
router.get('/:id/report-pdf', downloadEvidenceReportPDF);

export default router;
