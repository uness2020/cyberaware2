import { prisma } from "@/lib/prisma";

export class AuditService {
  async logEvent(data: { userId: string; action: string; details?: string; entityType?: string; entityId?: string; ipAddress?: string; metadata?: Record<string, unknown> }) {
    return prisma.activity.create({
      data: {
        userId: data.userId,
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId,
        details: data.details || (data.metadata ? JSON.stringify(data.metadata) : null),
        ipAddress: data.ipAddress,
      },
    });
  }

  async getAuditLogs(params: {
    tenantId: string;
    page?: number;
    pageSize?: number;
    search?: string;
    action?: string;
    userId?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const { tenantId, page = 1, pageSize = 20, search, action, userId, startDate, endDate } = params;
    const skip = (page - 1) * pageSize;

    const where: Record<string, unknown> = { user: { tenantId } };
    if (action) where.action = action;
    if (userId) where.userId = userId;
    if (search) {
      where.OR = [
        { action: { contains: search } },
        { details: { contains: search } },
        { user: { firstName: { contains: search } } },
        { user: { lastName: { contains: search } } },
      ];
    }
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) (where.createdAt as Record<string, unknown>).gte = new Date(startDate);
      if (endDate) (where.createdAt as Record<string, unknown>).lte = new Date(endDate);
    }

    const [items, total] = await Promise.all([
      prisma.activity.findMany({
        where: where as never,
        include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
      }),
      prisma.activity.count({ where: where as never }),
    ]);

    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  async getActionTypes(tenantId: string) {
    const actions = await prisma.activity.groupBy({
      by: ["action"],
      where: { user: { tenantId } },
      _count: { action: true },
      orderBy: { _count: { action: "desc" } },
    });
    return actions.map((a) => ({ action: a.action, count: a._count.action }));
  }
}

export const auditService = new AuditService();
