import cron from "node-cron";
import { scheduledNotificationService } from "@/services/scheduled-notification.service";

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

  isRunning = true;
  console.log("[Scheduler] Notification scheduler started (every minute)");
}
