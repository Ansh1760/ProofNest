import { Router } from 'express';
import {
  listRecords,
  getRecord,
  createRecord,
  updateRecord,
  trashRecord,
  restoreRecord,
  deleteRecordPermanently,
} from '../controllers/recordController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createRecordSchema, updateRecordSchema } from '../validators/recordValidators.js';

const router = Router();

router.use(requireAuth);

router.get('/', listRecords);
router.post('/', validate({ body: createRecordSchema }), createRecord);
router.get('/:id', getRecord);
router.patch('/:id', validate({ body: updateRecordSchema }), updateRecord);
router.post('/:id/trash', trashRecord);
router.post('/:id/restore', restoreRecord);
router.delete('/:id', deleteRecordPermanently);

export default router;
