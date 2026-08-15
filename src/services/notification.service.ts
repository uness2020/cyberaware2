import { prisma } from "@/lib/prisma";
import { webhookService } from "@/services/webhook.service";

export class NotificationService {
  async create(data: { userId: string; title: string; message: string; type?: string; event?: string; details?: Record<string, unknown> }) {
    const notification = await prisma.notification.create({
      data: {
        userId: data.userId,
        title: data.title,
        message: data.message,
        type: data.type ?? "INFO",
      },
    });

    if (data.event) {
      const user = await prisma.user.findUnique({ where: { id: data.userId }, select: { tenantId: true } });
      if (user) {
        webhookService.dispatch(user.tenantId, data.event, {
          event: data.event,
          title: data.title,
          message: data.message,
          details: data.details,
        }).catch(() => {});
      }
    }

    return notification;
  }

  async createForMany(userIds: string[], title: string, message: string, type?: string) {
    return prisma.notification.createMany({
      data: userIds.map((userId) => ({
        userId,
        title,
        message,
        type: type ?? "INFO",
      })),
    });
  }

  async getByUser(userId: string, unreadOnly?: boolean) {
    return prisma.notification.findMany({
      where: {
        userId,
        ...(unreadOnly ? { read: false } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  }

  async getUnreadCount(userId: string) {
    return prisma.notification.count({
      where: { userId, read: false },
    });
  }

  async markAsRead(id: string, userId: string) {
    return prisma.notification.updateMany({
      where: { id, userId },
      data: { read: true },
    });
  }

  async markAllAsRead(userId: string) {
    return prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });
  }

  async delete(id: string, userId: string) {
    return prisma.notification.deleteMany({
      where: { id, userId },
    });
  }

  async deleteAll(userId: string) {
    return prisma.notification.deleteMany({
      where: { userId },
    });
  }
}

export const notificationService = new NotificationService();
