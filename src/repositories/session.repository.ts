import { prisma } from "@/lib/prisma";

export class SessionRepository {
  async create(data: { token: string; userId: string; ipAddress?: string; userAgent?: string; expiresAt: Date }) {
    return prisma.session.create({ data });
  }

  async findByToken(token: string) {
    return prisma.session.findUnique({
      where: { token },
      include: { user: true },
    });
  }

  async deleteByToken(token: string) {
    return prisma.session.deleteMany({ where: { token } });
  }

  async deleteExpired() {
    return prisma.session.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
  }

  async deleteByUserId(userId: string) {
    return prisma.session.deleteMany({ where: { userId } });
  }
}

export const sessionRepository = new SessionRepository();
