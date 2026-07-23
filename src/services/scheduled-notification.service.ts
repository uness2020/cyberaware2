import { prisma } from "@/lib/prisma";

export class ScheduledNotificationService {
  async create(data: {
    title: string;
    message: string;
    type?: string;
    channel?: string;
    scheduledAt: Date;
    recurring?: boolean;
    cronExpr?: string;
    metadata?: string;
    tenantId: string;
  }) {
    return prisma.scheduledNotification.create({ data });
  }

  async getAll(tenantId: string, page: number = 1, pageSize: number = 20) {
    const skip = (page - 1) * pageSize;
    const [items, total] = await Promise.all([
      prisma.scheduledNotification.findMany({
        where: { tenantId },
        orderBy: { scheduledAt: "desc" },
        skip,
        take: pageSize,
      }),
      prisma.scheduledNotification.count({ where: { tenantId } }),
    ]);
    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  async getPending(tenantId: string) {
    return prisma.scheduledNotification.findMany({
      where: {
        tenantId,
        sentAt: null,
        scheduledAt: { lte: new Date() },
      },
    });
  }

  async markSent(id: string) {
    return prisma.scheduledNotification.update({
      where: { id },
      data: { sentAt: new Date() },
    });
  }

  async delete(id: string, tenantId: string) {
    return prisma.scheduledNotification.deleteMany({
      where: { id, tenantId },
    });
  }

  async processPending(tenantId: string) {
    const pending = await this.getPending(tenantId);
    let processed = 0;

    const tenantUsers = await prisma.user.findMany({
      where: { tenantId, status: "ACTIVE" },
      select: { id: true },
    });

    for (const notif of pending) {
      try {
        if (tenantUsers.length > 0) {
          await prisma.notification.createMany({
            data: tenantUsers.map((u) => ({
              userId: u.id,
              title: notif.title,
              message: notif.message,
              type: notif.type,
            })),
          });
        }
        await this.markSent(notif.id);
        processed++;
      } catch {
        // skip failed notifications
      }
    }
    return { processed, total: pending.length };
  }

  async processAllPending() {
    const tenants = await prisma.tenant.findMany({ select: { id: true } });
    let totalProcessed = 0;
    for (const tenant of tenants) {
      const result = await this.processPending(tenant.id);
      totalProcessed += result.processed;
    }
    return { processed: totalProcessed };
  }
}

export const scheduledNotificationService = new ScheduledNotificationService();
