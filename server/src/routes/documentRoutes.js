import { Router } from 'express';
import {
  listDocuments,
  uploadDocuments,
  getDocument,
  streamDocumentFile,
  updateDocument,
  trashDocument,
  restoreDocument,
  deleteDocumentPermanently,
  verifyDocumentIntegrity,
  listBeforeAfterComparisons,
} from '../controllers/documentController.js';
import { updateDocumentSchema } from '../controllers/documentController.js';
import { requireAuth } from '../middleware/auth.js';
import { uploadMiddleware } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);

router.get('/', listDocuments);
router.get('/comparisons', listBeforeAfterComparisons);
router.post('/', uploadMiddleware.array('files', 10), uploadDocuments);
router.get('/:id', getDocument);
router.get('/:id/file', streamDocumentFile);
router.patch('/:id', validate({ body: updateDocumentSchema }), updateDocument);
router.post('/:id/trash', trashDocument);
router.post('/:id/restore', restoreDocument);
router.post('/:id/verify', verifyDocumentIntegrity);
router.delete('/:id', deleteDocumentPermanently);

export default router;
