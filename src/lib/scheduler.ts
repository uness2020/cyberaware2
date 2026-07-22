import cron from "node-cron";
import { scheduledNotificationService } from "@/services/scheduled-notification.service";
import { deadlineReminderService } from "@/services/deadline-reminder.service";

let isRunning = false;

export function startScheduler() {
  if (isRunning) return;

  cron.schedule("* * * * *", async () => {
    try {
      await scheduledNotificationService.processAllPending();
    } catch (error) {
      console.error("[Scheduler] Error processing scheduled notifications:", error);
    }
  });

  cron.schedule("0 9 * * *", async () => {
    try {
      const result = await deadlineReminderService.checkAndSendReminders();
      console.log(`[Scheduler] Deadline reminders sent: ${result.sent}`);
    } catch (error) {
      console.error("[Scheduler] Error checking deadline reminders:", error);
    }
  });

  isRunning = true;
  console.log("[Scheduler] Notification scheduler started (every minute + daily deadline check at 9AM)");
}
