import cron from 'node-cron';
import { Reminder } from '../models/Reminder.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { sendEmail } from '../services/emailService.js';
import { env } from '../config/env.js';

let cronTask = null;

/**
 * Evaluate active/snoozed reminders and create idempotent notifications
 * for any leadDays offsets that have been reached.
 */
export async function processDueReminders(now = new Date()) {
  // Reactivate snoozed reminders whose snooze window has passed
  await Reminder.updateMany(
    { status: 'snoozed', snoozedUntil: { $lte: now } },
    { $set: { status: 'active', snoozedUntil: null } }
  );

  const candidates = await Reminder.find({
    status: 'active',
  }).lean();

  let createdCount = 0;

  for (const reminder of candidates) {
    const dueMs = new Date(reminder.dueDate).getTime();
    const diffDays = Math.ceil((dueMs - now.getTime()) / (24 * 60 * 60 * 1000));
    const leadDays = Array.isArray(reminder.leadDays) ? reminder.leadDays : [30, 15, 7, 1, 0];
    const triggered = new Set(reminder.triggeredOffsets || []);

    // Sort descending so we trigger the most relevant offset if multiple became due
    const dueOffsets = leadDays.filter((offset) => diffDays <= offset && !triggered.has(offset));
    if (dueOffsets.length === 0) continue;

    const user = await User.findById(reminder.ownerId).lean();
    if (!user) continue;

    for (const offset of dueOffsets) {
      const uniqueKey = `reminder:${reminder._id}:${offset}:${new Date(reminder.dueDate)
        .toISOString()
        .slice(0, 10)}`;

      const daysLabel =
        diffDays <= 0
          ? diffDays === 0
            ? 'due today'
            : `overdue by ${Math.abs(diffDays)} day(s)`
          : `due in ${diffDays} day(s)`;

      const message = `${reminder.title} is ${daysLabel} (${new Date(
        reminder.dueDate
      ).toLocaleDateString()}).`;

      try {
        // Atomic check-and-push on Reminder to prevent duplicate triggers
        const updated = await Reminder.findOneAndUpdate(
          { _id: reminder._id, triggeredOffsets: { $ne: offset } },
          { $addToSet: { triggeredOffsets: offset } },
          { new: true }
        );
        if (!updated) continue;

        let emailSent = false;
        if (user.notificationPreferences?.emailEnabled) {
          const emailRes = await sendEmail({
            to: user.email,
            subject: `ProofNest Reminder: ${reminder.title}`,
            text: message,
            html: `<p><strong>ProofNest Reminder</strong></p><p>${message}</p>`,
          });
          emailSent = emailRes.accepted || emailRes.fallback;
        }

        if (user.notificationPreferences?.inAppEnabled !== false) {
          await Notification.create({
            ownerId: user._id,
            reminderId: reminder._id,
            recordId: reminder.recordId,
            disputeId: reminder.disputeId,
            title: reminder.title,
            message,
            type: 'reminder',
            emailSent,
            uniqueKey,
          });
          createdCount += 1;
        }
      } catch (err) {
        // Ignore duplicate key errors (idempotent)
        if (err.code !== 11000 && !env.isTest) {
          console.error('[ReminderJob] Error processing reminder:', err.message);
        }
      }
    }
  }

  return { checked: candidates.length, createdCount };
}

export function startReminderCron() {
  if (!env.enableReminderCron || env.isTest) return null;
  if (cronTask) return cronTask;

  cronTask = cron.schedule(env.reminderCronSchedule, () => {
    processDueReminders().catch((err) => {
      console.error('[ReminderCron] Failed:', err.message);
    });
  });

  // Run once shortly after startup so missed reminders while server was asleep are caught
  setTimeout(() => {
    processDueReminders().catch(() => {});
  }, 5000);

  return cronTask;
}

export function stopReminderCron() {
  if (cronTask) {
    cronTask.stop();
    cronTask = null;
  }
}
