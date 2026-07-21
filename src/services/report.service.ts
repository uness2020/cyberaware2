import { prisma } from "@/lib/prisma";

export class ReportService {
  async generateUserProgress(tenantId: string) {
    const users = await prisma.user.findMany({
      where: { tenantId },
      include: {
        courseEnrollments: { include: { course: { select: { title: true } } } },
        quizAttempts: { select: { score: true, passed: true } },
        role: { select: { name: true } },
      },
    });
    return users.map((u) => ({
      name: `${u.firstName} ${u.lastName}`,
      email: u.email,
      role: u.role.name,
      department: u.department || "",
      coursesEnrolled: u.courseEnrollments.length,
      coursesCompleted: u.courseEnrollments.filter((e) => e.status === "COMPLETED").length,
      avgProgress: u.courseEnrollments.length > 0 ? Math.round(u.courseEnrollments.reduce((s, e) => s + e.progress, 0) / u.courseEnrollments.length) : 0,
      quizzesTaken: u.quizAttempts.length,
      quizzesPassed: u.quizAttempts.filter((a) => a.passed).length,
      avgQuizScore: u.quizAttempts.length > 0 ? Math.round(u.quizAttempts.reduce((s, a) => s + (a.score || 0), 0) / u.quizAttempts.length) : 0,
    }));
  }

  async generateTeamPerformance(tenantId: string) {
    const teams = await prisma.team.findMany({
      where: { tenantId },
      include: {
        members: {
          include: {
            user: {
              include: {
                courseEnrollments: { select: { status: true, progress: true } },
                quizAttempts: { select: { score: true, passed: true } },
              },
            },
          },
        },
      },
    });
    return teams.map((t) => {
      const members = t.members.map((m) => m.user);
      return {
        team: t.name,
        memberCount: members.length,
        avgProgress: members.length > 0 ? Math.round(members.reduce((s, m) => s + (m.courseEnrollments.length > 0 ? m.courseEnrollments.reduce((s2, e) => s2 + e.progress, 0) / m.courseEnrollments.length : 0), 0) / members.length) : 0,
        completionRate: members.length > 0 ? Math.round(members.reduce((s, m) => s + m.courseEnrollments.filter((e) => e.status === "COMPLETED").length, 0) / Math.max(members.reduce((s, m) => s + m.courseEnrollments.length, 0), 1) * 100) : 0,
        avgQuizScore: members.length > 0 ? Math.round(members.reduce((s, m) => s + (m.quizAttempts.length > 0 ? m.quizAttempts.reduce((s2, a) => s2 + (a.score || 0), 0) / m.quizAttempts.length : 0), 0) / members.length) : 0,
      };
    });
  }

  async generateCourseAnalytics(tenantId: string) {
    const courses = await prisma.course.findMany({
      where: { tenantId },
      include: {
        _count: { select: { enrollments: true, quizzes: true } },
        enrollments: { select: { status: true, progress: true } },
      },
    });
    return courses.map((c) => ({
      course: c.title,
      status: c.status,
      difficulty: c.difficulty,
      enrollments: c._count.enrollments,
      quizzes: c._count.quizzes,
      completionRate: c._count.enrollments > 0 ? Math.round(c.enrollments.filter((e) => e.status === "COMPLETED").length / c._count.enrollments * 100) : 0,
      avgProgress: c._count.enrollments > 0 ? Math.round(c.enrollments.reduce((s, e) => s + e.progress, 0) / c._count.enrollments) : 0,
    }));
  }

  async generateCompliance(tenantId: string) {
    const users = await prisma.user.findMany({
      where: { tenantId },
      include: {
        courseEnrollments: {
          where: { course: { required: true } },
          select: { status: true, progress: true },
        },
        role: { select: { name: true } },
      },
    });
    return users.map((u) => {
      const required = u.courseEnrollments.length;
      const completed = u.courseEnrollments.filter((e) => e.status === "COMPLETED").length;
      return {
        name: `${u.firstName} ${u.lastName}`,
        role: u.role.name,
        requiredCourses: required,
        completed,
        complianceRate: required > 0 ? Math.round(completed / required * 100) : 100,
        status: required === 0 ? "N/A" : completed === required ? "Compliant" : "Non-Compliant",
      };
    });
  }

  async generateSecurityOverview(tenantId: string) {
    const users = await prisma.user.findMany({
      where: { tenantId },
      include: { twoFactorSecret: { select: { id: true } } },
    });
    const totalUsers = users.length;
    const with2FA = users.filter((u) => u.twoFactorSecret !== null).length;
    const recentLogins = await prisma.loginHistory.count({
      where: { user: { tenantId }, success: true, createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
    });
    const failedLogins = await prisma.loginHistory.count({
      where: { user: { tenantId }, success: false, createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
    });
    const activeSessions = await prisma.deviceSession.count({
      where: { user: { tenantId } },
    });
    return {
      totalUsers,
      twoFactorEnabled: with2FA,
      twoFactorRate: totalUsers > 0 ? Math.round(with2FA / totalUsers * 100) : 0,
      recentLogins,
      failedLogins,
      activeSessions,
    };
  }

  async generateDepartmentSummary(tenantId: string) {
    const departments = await prisma.user.groupBy({
      by: ["department"],
      where: { tenantId, department: { not: null } },
      _count: { id: true },
    });
    const results = [];
    for (const dept of departments) {
      const users = await prisma.user.findMany({
        where: { tenantId, department: dept.department },
        include: { courseEnrollments: { select: { status: true, progress: true } } },
      });
      const totalEnrolled = users.reduce((s, u) => s + u.courseEnrollments.length, 0);
      const totalCompleted = users.reduce((s, u) => s + u.courseEnrollments.filter((e) => e.status === "COMPLETED").length, 0);
      results.push({
        department: dept.department,
        userCount: dept._count.id,
        totalEnrollments: totalEnrolled,
        completedEnrollments: totalCompleted,
        avgProgress: totalEnrolled > 0 ? Math.round(users.reduce((s, u) => s + u.courseEnrollments.reduce((s2, e) => s2 + e.progress, 0), 0) / totalEnrolled) : 0,
      });
    }
    return results;
  }

  toCSV(data: Record<string, unknown>[]) {
    if (data.length === 0) return "";
    const headers = Object.keys(data[0]);
    const rows = data.map((row) => headers.map((h) => {
      const val = row[h];
      return typeof val === "string" && val.includes(",") ? `"${val}"` : String(val ?? "");
    }).join(","));
    return [headers.join(","), ...rows].join("\n");
  }

  toHTMLTable(data: Record<string, unknown>[], title: string) {
    if (data.length === 0) return `<html><body><h1>${title}</h1><p>No data</p></body></html>`;
    const headers = Object.keys(data[0]);
    const headerRow = headers.map((h) => `<th style="padding:8px;background:#1a1a1a;color:#d4d4d8;border:1px solid #333;text-align:left">${h}</th>`).join("");
    const rows = data.map((row) => {
      const cells = headers.map((h) => `<td style="padding:6px 8px;border:1px solid #333;color:#a1a1aa">${row[h] ?? ""}</td>`).join("");
      return `<tr>${cells}</tr>`;
    }).join("");
    return `<!DOCTYPE html><html><head><title>${title}</title><style>body{font-family:system-ui;padding:40px;background:#0a0a0a;color:#d4d4d8}h1{color:#e4e4e7}table{border-collapse:collapse;width:100%}</style></head><body><h1>${title}</h1><table><thead><tr>${headerRow}</tr></thead><tbody>${rows}</tbody></table></body></html>`;
  }
}

export const reportService = new ReportService();
