import { prisma } from "@/lib/prisma";

export class GDRPService {
  async recordConsent(userId: string, opts?: { ip?: string; userAgent?: string; granted?: boolean }) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("User not found");

    const granted = opts?.granted ?? true;
    await prisma.consentRecord.create({
      data: {
        userId,
        version: "1.0",
        granted,
        ipAddress: opts?.ip,
        userAgent: opts?.userAgent,
      },
    });

    await prisma.user.update({
      where: { id: userId },
      data: {
        gdprConsentAt: granted ? new Date() : null,
        gdprConsentVersion: "1.0",
      },
    });

    return prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, gdprConsentAt: true, gdprConsentVersion: true },
    });
  }

  async getConsent(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { gdprConsentAt: true, gdprConsentVersion: true },
    });
    const records = await prisma.consentRecord.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return {
      consented: !!user?.gdprConsentAt,
      consentAt: user?.gdprConsentAt,
      consentVersion: user?.gdprConsentVersion,
      history: records,
    };
  }

  async buildExport(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: { select: { name: true } },
        teamMemberships: { include: { team: { select: { name: true, department: true } } } },
        courseEnrollments: {
          include: { course: { select: { title: true, contentType: true } } },
          select: { status: true, progress: true, completedAt: true, startedAt: true, course: { select: { title: true, contentType: true } } },
        },
        quizAttempts: {
          include: { quiz: { select: { title: true } } },
          select: { score: true, totalPoints: true, passed: true, completedAt: true, createdAt: true, quiz: { select: { title: true } } },
        },
        notifications: {
          select: { title: true, message: true, type: true, read: true, createdAt: true },
        },
        certificates: { include: { course: { select: { title: true } } } },
        userXP: true,
        userBadges: { include: { badge: { select: { name: true, icon: true } } } },
        activities: {
          select: { action: true, details: true, entityType: true, entityId: true, createdAt: true },
        },
        chatConversations: {
          include: { messages: { select: { role: true, content: true, createdAt: true } } },
          select: { id: true, title: true, messages: { select: { role: true, content: true, createdAt: true } } },
        },
        loginHistory: { select: { ipAddress: true, userAgent: true, success: true, failureReason: true, createdAt: true } },
        deviceSessions: { select: { deviceName: true, deviceType: true, ipAddress: true, userAgent: true, lastActiveAt: true, createdAt: true } },
        consentRecords: true,
      },
    });
    if (!user) throw new Error("User not found");

    const safeUser = Object.fromEntries(
      Object.entries(user).filter(([key]) => key !== "passwordHash")
    );
    return {
      exportedAt: new Date().toISOString(),
      user: safeUser,
    };
  }

  async requestExport(userId: string) {
    const data = await this.buildExport(userId);
    return prisma.dataExport.create({
      data: {
        userId,
        type: "JSON",
        status: "COMPLETED",
        data: JSON.stringify(data),
        completedAt: new Date(),
      },
    });
  }

  async getExports(userId: string) {
    return prisma.dataExport.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
  }

  async eraseAccount(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
    if (!user) throw new Error("User not found");

    const exportRequest = await this.requestExport(userId);
    const data = exportRequest.data;

    const managedTeams = await prisma.team.findMany({ where: { managerId: userId }, select: { id: true } });
    for (const team of managedTeams) {
      await prisma.team.delete({ where: { id: team.id } });
    }

    await prisma.$transaction([
      prisma.consentRecord.deleteMany({ where: { userId } }),
      prisma.dataExport.deleteMany({ where: { userId } }),
      prisma.deviceSession.deleteMany({ where: { userId } }),
      prisma.loginHistory.deleteMany({ where: { userId } }),
      prisma.twoFactorSecret.deleteMany({ where: { userId } }),
      prisma.reportJob.deleteMany({ where: { userId } }),
      prisma.certificate.deleteMany({ where: { userId } }),
      prisma.learningAnalytics.deleteMany({ where: { userId } }),
      prisma.learningGoal.deleteMany({ where: { userId } }),
      prisma.userWeeklyGoal.deleteMany({ where: { userId } }),
      prisma.userDailyChallenge.deleteMany({ where: { userId } }),
      prisma.userBadge.deleteMany({ where: { userId } }),
      prisma.userXP.deleteMany({ where: { userId } }),
      prisma.chatConversation.deleteMany({ where: { userId } }),
      prisma.quizAttempt.deleteMany({ where: { userId } }),
      prisma.courseEnrollment.deleteMany({ where: { userId } }),
      prisma.activity.deleteMany({ where: { userId } }),
      prisma.notification.deleteMany({ where: { userId } }),
      prisma.userTeam.deleteMany({ where: { userId } }),
      prisma.session.deleteMany({ where: { userId } }),
      prisma.refreshToken.deleteMany({ where: { userId } }),
      prisma.passwordReset.deleteMany({ where: { userId } }),
    ]);

    await prisma.user.update({
      where: { id: userId },
      data: {
        email: `deleted-${Date.now()}@cyberaware.local`,
        firstName: "Deleted",
        lastName: "User",
        passwordHash: "!",
        status: "DELETED",
        gdprConsentAt: null,
        avatarUrl: null,
        phone: null,
        jobTitle: null,
        department: null,
      },
    });

    return { email: user.email, data };
  }
}

export const gdprService = new GDRPService();
