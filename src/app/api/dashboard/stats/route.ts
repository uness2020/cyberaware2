import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const isAdmin = user.role.name === "ADMIN";
    const isManager = user.role.name === "MANAGER";

    if (isAdmin) {
      const [totalUsers, totalTeams, activeUsers, totalCourses, totalQuizzes, recentActivities] = await Promise.all([
        prisma.user.count({ where: { tenantId: user.tenantId } }),
        prisma.team.count({ where: { tenantId: user.tenantId } }),
        prisma.user.count({ where: { tenantId: user.tenantId, status: "ACTIVE" } }),
        prisma.course.count({ where: { tenantId: user.tenantId } }),
        prisma.quiz.count({ where: {} }),
        prisma.activity.findMany({
          take: 10,
          include: { user: { select: { firstName: true, lastName: true } } },
          orderBy: { createdAt: "desc" },
        }),
      ]);
      return NextResponse.json({
        success: true,
        data: { view: "admin", totalUsers, totalTeams, activeUsers, totalCourses, totalQuizzes, recentActivities },
      });
    }

    if (isManager) {
      const teamMembers = await prisma.user.findMany({
        where: { tenantId: user.tenantId, teamMemberships: { some: { team: { managerId: user.id } } } },
        include: {
          courseEnrollments: { select: { status: true, progress: true } },
          quizAttempts: { select: { score: true, passed: true } },
        },
      });
      const totalEnrolled = teamMembers.reduce((s, m) => s + m.courseEnrollments.length, 0);
      const totalCompleted = teamMembers.reduce((s, m) => s + m.courseEnrollments.filter((e) => e.status === "COMPLETED").length, 0);
      const atRisk = teamMembers.filter((m) => {
        const avg = m.courseEnrollments.length > 0 ? m.courseEnrollments.reduce((s, e) => s + e.progress, 0) / m.courseEnrollments.length : 0;
        return m.courseEnrollments.length > 0 && avg < 30;
      });
      const myCourses = await prisma.courseEnrollment.findMany({
        where: { userId: user.id },
        include: { course: { select: { id: true, title: true, difficulty: true } } },
        orderBy: { lastAccessedAt: "desc" },
        take: 5,
      });
      return NextResponse.json({
        success: true,
        data: {
          view: "manager",
          memberCount: teamMembers.length,
          completionRate: totalEnrolled > 0 ? Math.round(totalCompleted / totalEnrolled * 100) : 0,
          atRiskCount: atRisk.length,
          atRiskMembers: atRisk.slice(0, 5).map((m) => ({ id: m.id, firstName: m.firstName, lastName: m.lastName })),
          myCourses,
        },
      });
    }

    // Regular user
    const enrollments = await prisma.courseEnrollment.findMany({
      where: { userId: user.id },
      include: { course: { select: { id: true, title: true, difficulty: true, estimatedMinutes: true, category: { select: { name: true, color: true } } } } },
      orderBy: { lastAccessedAt: "desc" },
    });
    const myQuizzes = await prisma.quizAttempt.findMany({
      where: { userId: user.id },
      include: { quiz: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take: 10,
    });
    const certificates = await prisma.certificate.count({ where: { userId: user.id } });
    const totalEnrolled = enrollments.length;
    const completedCount = enrollments.filter((e) => e.status === "COMPLETED").length;
    const inProgress = enrollments.filter((e) => e.status !== "COMPLETED" && e.progress > 0);
    const avgProgress = totalEnrolled > 0 ? Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / totalEnrolled) : 0;
    const avgQuizScore = myQuizzes.length > 0 ? Math.round(myQuizzes.reduce((s, q) => s + (q.score || 0), 0) / myQuizzes.length) : 0;

    return NextResponse.json({
      success: true,
      data: {
        view: "user",
        totalEnrolled,
        completedCount,
        inProgressCount: inProgress.length,
        avgProgress,
        certificates,
        avgQuizScore,
        recentCourses: enrollments.slice(0, 5).map((e) => ({
          id: e.course.id,
          title: e.course.title,
          difficulty: e.course.difficulty,
          progress: e.progress,
          status: e.status,
          category: e.course.category,
          estimatedMinutes: e.course.estimatedMinutes,
        })),
        recentQuizzes: myQuizzes.slice(0, 5).map((q) => ({
          id: q.quizId,
          title: q.quiz?.title || "Quiz",
          score: q.score,
          passed: q.passed,
          createdAt: q.createdAt,
        })),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch stats";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
