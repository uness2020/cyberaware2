import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const isAdmin = user.role.name === "ADMIN";
    const isManager = user.role.name === "MANAGER";

    const userWhere =
      isManager && !isAdmin
        ? { tenantId: user.tenantId, teamMemberships: { some: { team: { managerId: user.id } } } }
        : { tenantId: user.tenantId };

    const teamWhere =
      isManager && !isAdmin ? { managerId: user.id, tenantId: user.tenantId } : { tenantId: user.tenantId };

    const [totalUsers, totalTeams, activeUsers, totalCourses, totalQuizzes, recentActivities] =
      await Promise.all([
        prisma.user.count({ where: userWhere }),
        prisma.team.count({ where: teamWhere }),
        prisma.user.count({
          where: { ...userWhere, status: "ACTIVE" },
        }),
        prisma.course.count({
          where: isAdmin || isManager ? { tenantId: user.tenantId } : { tenantId: user.tenantId, status: "PUBLISHED" },
        }),
        prisma.quiz.count({
          where: isAdmin || isManager ? {} : { status: "PUBLISHED" },
        }),
        prisma.activity.findMany({
          take: 10,
          include: {
            user: {
              select: { firstName: true, lastName: true },
            },
          },
          orderBy: { createdAt: "desc" },
        }),
      ]);

    return NextResponse.json({
      success: true,
      data: {
        totalUsers,
        totalTeams,
        activeUsers,
        totalCourses,
        totalQuizzes,
        recentActivities,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch stats";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
