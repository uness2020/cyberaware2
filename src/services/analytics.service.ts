import { prisma } from "@/lib/prisma";

export class AnalyticsService {
  async getAdminStats(tenantId: string) {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [totalUsers, activeUsers, totalCourses, publishedCourses, totalQuizzes, totalEnrollments, completedEnrollments, recentEnrollments, weeklyEnrollments] = await Promise.all([
      prisma.user.count({ where: { tenantId } }),
      prisma.user.count({ where: { tenantId, status: "ACTIVE" } }),
      prisma.course.count({ where: { tenantId } }),
      prisma.course.count({ where: { tenantId, status: "PUBLISHED" } }),
      prisma.quiz.count({ where: { course: { tenantId } } }),
      prisma.courseEnrollment.count({ where: { course: { tenantId } } }),
      prisma.courseEnrollment.count({ where: { course: { tenantId }, status: "COMPLETED" } }),
      prisma.courseEnrollment.count({ where: { course: { tenantId }, createdAt: { gte: thirtyDaysAgo } } }),
      prisma.courseEnrollment.count({ where: { course: { tenantId }, createdAt: { gte: sevenDaysAgo } } }),
    ]);

    const avgQuizScore = await prisma.quizAttempt.aggregate({
      where: { quiz: { course: { tenantId } } },
      _avg: { score: true },
    });

    const totalAttempts = await prisma.quizAttempt.count({ where: { quiz: { course: { tenantId } } } });
    const passedAttempts = await prisma.quizAttempt.count({ where: { quiz: { course: { tenantId } }, passed: true } });

    const departmentStats = await this.getDepartmentStats(tenantId);
    const categoryStats = await this.getCategoryStats(tenantId);

    return {
      overview: {
        totalUsers, activeUsers, totalCourses, publishedCourses,
        totalQuizzes, totalEnrollments, completedEnrollments,
        recentEnrollments, weeklyEnrollments,
        completionRate: totalEnrollments > 0 ? Math.round((completedEnrollments / totalEnrollments) * 100) : 0,
        avgQuizScore: Math.round(avgQuizScore._avg.score || 0),
        quizPassRate: totalAttempts > 0 ? Math.round((passedAttempts / totalAttempts) * 100) : 0,
      },
      departmentStats,
      categoryStats,
    };
  }

  async getManagerStats(userId: string, tenantId: string) {
    const managedTeams = await prisma.team.findMany({
      where: { managerId: userId },
      include: { members: { include: { user: { select: { id: true, firstName: true, lastName: true, department: true } } } } },
    });

    const memberIds = managedTeams.flatMap((t) => t.members.map((m) => m.user.id));

    if (memberIds.length === 0) {
      return { teams: managedTeams, memberStats: [], completionRate: 0, atRiskMembers: [] };
    }

    const enrollments = await prisma.courseEnrollment.findMany({
      where: { userId: { in: memberIds } },
      include: { course: { select: { title: true, difficulty: true } } },
    });

    const totalEnrollments = enrollments.length;
    const completedEnrollments = enrollments.filter((e) => e.status === "COMPLETED").length;

    const memberStats = managedTeams.flatMap((t) =>
      t.members.map((m) => {
        const userEnrollments = enrollments.filter((e) => e.userId === m.user.id);
        const completed = userEnrollments.filter((e) => e.status === "COMPLETED").length;
        const avgProgress = userEnrollments.length > 0
          ? Math.round(userEnrollments.reduce((sum, e) => sum + e.progress, 0) / userEnrollments.length)
          : 0;
        return {
          ...m.user,
          teamName: t.name,
          enrolled: userEnrollments.length,
          completed,
          avgProgress,
          atRisk: avgProgress < 30 && userEnrollments.length > 0,
        };
      })
    );

    return {
      teams: managedTeams.map((t) => ({ id: t.id, name: t.name, memberCount: t.members.length })),
      memberStats,
      completionRate: totalEnrollments > 0 ? Math.round((completedEnrollments / totalEnrollments) * 100) : 0,
      atRiskMembers: memberStats.filter((m) => m.atRisk),
    };
  }

  async getDepartmentStats(tenantId: string) {
    const users = await prisma.user.findMany({
      where: { tenantId },
      select: { id: true, department: true },
    });

    const deptMap: Record<string, { total: number; completed: number; avgProgress: number }> = {};

    for (const user of users) {
      const dept = user.department || "Unassigned";
      if (!deptMap[dept]) deptMap[dept] = { total: 0, completed: 0, avgProgress: 0 };

      const enrollments = await prisma.courseEnrollment.findMany({
        where: { userId: user.id },
        select: { status: true, progress: true },
      });
      deptMap[dept].total += enrollments.length;
      deptMap[dept].completed += enrollments.filter((e) => e.status === "COMPLETED").length;
      if (enrollments.length > 0) {
        deptMap[dept].avgProgress += Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / enrollments.length);
      }
    }

    return Object.entries(deptMap).map(([department, stats]) => ({
      department,
      ...stats,
      avgProgress: stats.total > 0 ? Math.round(stats.avgProgress / users.filter((u) => (u.department || "Unassigned") === department).length) : 0,
    }));
  }

  async getCategoryStats(tenantId: string) {
    const categories = await prisma.category.findMany({
      where: { tenantId },
      include: {
        courses: {
          select: {
            id: true,
            enrollments: { select: { status: true, progress: true } },
          },
        },
      },
    });

    return categories.map((cat) => {
      const allEnrollments = cat.courses.flatMap((c) => c.enrollments);
      return {
        category: cat.name,
        color: cat.color,
        courseCount: cat.courses.length,
        totalEnrollments: allEnrollments.length,
        completedEnrollments: allEnrollments.filter((e) => e.status === "COMPLETED").length,
        avgProgress: allEnrollments.length > 0
          ? Math.round(allEnrollments.reduce((s, e) => s + e.progress, 0) / allEnrollments.length)
          : 0,
      };
    });
  }
}

export const analyticsService = new AnalyticsService();
