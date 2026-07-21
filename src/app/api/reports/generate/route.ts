import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { requireAnyPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const perm = await requireAnyPermission(user, ["reports:read"]);
    if (!perm.allowed) return NextResponse.json({ success: false, error: perm.error }, { status: 403 });

    const body = await request.json();
    const { type, format } = body;

    if (format === "CSV") {
      let csvContent = "";

      if (type === "user-progress") {
        const users = await prisma.user.findMany({
          where: { tenantId: user.tenantId },
          include: {
            courseEnrollments: { include: { course: { select: { title: true } } } },
            role: { select: { name: true } },
          },
        });
        csvContent = "Name,Email,Role,Department,Courses Enrolled,Courses Completed,Avg Progress\n";
        for (const u of users) {
          const completed = u.courseEnrollments.filter((e) => e.status === "COMPLETED").length;
          const avgProgress = u.courseEnrollments.length > 0 ? Math.round(u.courseEnrollments.reduce((s, e) => s + e.progress, 0) / u.courseEnrollments.length) : 0;
          csvContent += `"${u.firstName} ${u.lastName}","${u.email}","${u.role.name}","${u.department || ""}",${u.courseEnrollments.length},${completed},${avgProgress}%\n`;
        }
      } else if (type === "course-analytics") {
        const courses = await prisma.course.findMany({
          where: { tenantId: user.tenantId },
          include: { _count: { select: { enrollments: true, quizzes: true } } },
        });
        csvContent = "Course,Status,Difficulty,Enrollments,Quizzes\n";
        for (const c of courses) {
          csvContent += `"${c.title}","${c.status}","${c.difficulty}",${c._count.enrollments},${c._count.quizzes}\n`;
        }
      } else {
        csvContent = "Report Type,Generated At\n";
        csvContent += `"${type}","${new Date().toISOString()}"\n`;
      }

      return new NextResponse(csvContent, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="${type}-report.csv"`,
        },
      });
    }

    return NextResponse.json({ success: true, data: { message: `${format} report generation not yet implemented. Use CSV export.` } });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
