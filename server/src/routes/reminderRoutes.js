import { Router } from 'express';
import {
  listReminders,
  createReminder,
  completeReminder,
  snoozeReminder,
  deleteReminder,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  createReminderSchema,
  snoozeReminderSchema,
} from '../controllers/reminderController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/reminders', requireAuth, listReminders);
router.post('/reminders', requireAuth, validate({ body: createReminderSchema }), createReminder);
router.post('/reminders/:id/complete', requireAuth, completeReminder);
router.post('/reminders/:id/snooze', requireAuth, validate({ body: snoozeReminderSchema }), snoozeReminder);
router.delete('/reminders/:id', requireAuth, deleteReminder);

router.get('/notifications', requireAuth, listNotifications);
router.post('/notifications/:id/read', requireAuth, markNotificationRead);
router.post('/notifications/read-all', requireAuth, markAllNotificationsRead);

export default router;
