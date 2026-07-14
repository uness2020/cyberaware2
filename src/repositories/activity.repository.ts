import { prisma } from "@/lib/prisma";

export class ActivityRepository {
  async create(data: { userId: string; action: string; details?: string; ipAddress?: string }) {
    return prisma.activity.create({ data });
  }

  async findRecent(limit: number = 10) {
    return prisma.activity.findMany({
      take: limit,
      include: {
        user: {
          select: { firstName: true, lastName: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async findByUserId(userId: string, limit: number = 10) {
    return prisma.activity.findMany({
      where: { userId },
      take: limit,
      orderBy: { createdAt: "desc" },
    });
  }
}

export const activityRepository = new ActivityRepository();
