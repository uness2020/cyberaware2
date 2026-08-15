import { prisma } from "@/lib/prisma";
import bcryptjs from "bcryptjs";
import speakeasy from "speakeasy";

export class SecurityService {
  async setupTwoFactor(userId: string) {
    const secret = speakeasy.generateSecret({
      name: `CyberAware (${userId.slice(0, 8)})`,
      issuer: "CyberAware",
    });

    const existing = await prisma.twoFactorSecret.findUnique({ where: { userId } });
    if (existing) {
      return prisma.twoFactorSecret.update({
        where: { userId },
        data: { secret: secret.base32, verified: false },
      });
    }

    return prisma.twoFactorSecret.create({
      data: { userId, secret: secret.base32, enabled: false, verified: false },
    });
  }

  async verifyTwoFactor(userId: string, token: string) {
    const record = await prisma.twoFactorSecret.findUnique({ where: { userId } });
    if (!record) throw new Error("2FA not set up");

    const verified = speakeasy.totp.verify({
      secret: record.secret,
      encoding: "base32",
      token,
    });
    if (!verified) throw new Error("Invalid token");

    await prisma.twoFactorSecret.update({
      where: { userId },
      data: { enabled: true, verified: true },
    });

    return { success: true };
  }

  async disableTwoFactor(userId: string, password: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("User not found");

    const valid = await bcryptjs.compare(password, user.passwordHash);
    if (!valid) throw new Error("Invalid password");

    await prisma.twoFactorSecret.delete({ where: { userId } }).catch(() => {});
    return { success: true };
  }

  async getTwoFactorStatus(userId: string) {
    const record = await prisma.twoFactorSecret.findUnique({ where: { userId } });
    return {
      enabled: record?.enabled || false,
      verified: record?.verified || false,
    };
  }

  async getLoginHistory(userId: string, limit: number = 20) {
    return prisma.loginHistory.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  async logLogin(data: { userId: string; ipAddress?: string; userAgent?: string; success: boolean; failureReason?: string }) {
    return prisma.loginHistory.create({ data });
  }

  async getDeviceSessions(userId: string) {
    return prisma.deviceSession.findMany({
      where: { userId },
      orderBy: { lastActiveAt: "desc" },
    });
  }

  async updateDeviceSession(userId: string, data: { deviceName?: string; deviceType?: string; ipAddress?: string; userAgent?: string }) {
    const session = await prisma.deviceSession.findFirst({
      where: { userId, userAgent: data.userAgent || undefined },
    });

    if (session) {
      return prisma.deviceSession.update({
        where: { id: session.id },
        data: { lastActiveAt: new Date(), ipAddress: data.ipAddress },
      });
    }

    return prisma.deviceSession.create({
      data: { userId, ...data },
    });
  }

  async revokeDeviceSession(sessionId: string, userId: string) {
    const session = await prisma.deviceSession.findFirst({ where: { id: sessionId, userId } });
    if (!session) throw new Error("Session not found");
    return prisma.deviceSession.delete({ where: { id: sessionId } });
  }

  async getSecurityOverview(tenantId: string) {
    const totalUsers = await prisma.user.count({ where: { tenantId } });
    const usersWith2FA = await prisma.twoFactorSecret.count({ where: { enabled: true, user: { tenantId } } });
    const failedLoginsToday = await prisma.loginHistory.count({
      where: { success: false, createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
    });
    const lockedUsers = await prisma.user.count({ where: { tenantId, lockedUntil: { not: null } } });
    const totalSessions = await prisma.deviceSession.count({ where: { user: { tenantId } } });

    return {
      totalUsers,
      usersWith2FA,
      twoFactorRate: totalUsers > 0 ? Math.round((usersWith2FA / totalUsers) * 100) : 0,
      failedLoginsToday,
      lockedUsers,
      totalSessions,
    };
  }
}

export const securityService = new SecurityService();
