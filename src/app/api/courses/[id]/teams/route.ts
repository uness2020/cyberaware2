import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";
import { courseTeamService } from "@/services/course-team.service";
import { webhookService } from "@/services/webhook.service";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const course = await prisma.course.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!course) {
      return NextResponse.json({ success: false, error: "Course not found" }, { status: 404 });
    }

    const assignments = await courseTeamService.getByCourse(id);
    return NextResponse.json({ success: true, data: assignments });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch team assignments";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const perm = await requirePermission(user, "courses:write");
    if (!perm.allowed) {
      return NextResponse.json({ success: false, error: perm.error }, { status: 403 });
    }

    const course = await prisma.course.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!course) {
      return NextResponse.json({ success: false, error: "Course not found" }, { status: 404 });
    }

    const body = await request.json();
    const teamIds: string[] = Array.isArray(body.teamIds) ? body.teamIds : [];
    const action = body.action === "unassign" ? "unassign" : "assign";

    if (action === "assign") {
      const required = body.required === true;
      const deadline = body.deadline ? new Date(body.deadline) : null;

      const teams = await prisma.team.findMany({
        where: { id: { in: teamIds }, tenantId: user.tenantId },
        select: { id: true, name: true },
      });
      if (teams.length !== teamIds.length) {
        return NextResponse.json({ success: false, error: "One or more teams not found" }, { status: 400 });
      }

      const assignments = await courseTeamService.assign(id, teamIds, { required, deadline });
      const members = await prisma.userTeam.findMany({
        where: { teamId: { in: teamIds } },
        include: { user: { select: { id: true } } },
      });
      const memberIds = [...new Set(members.map((m) => m.userId))];

      if (memberIds.length > 0) {
        for (const memberId of memberIds) {
          await prisma.courseEnrollment.upsert({
            where: { userId_courseId: { userId: memberId, courseId: id } },
            update: {},
            create: { userId: memberId, courseId: id, status: "NOT_STARTED" },
          });
        }
      }

      webhookService.dispatch(user.tenantId, "COURSE_ASSIGNED", {
        event: "COURSE_ASSIGNED",
        title: `Course assigned to teams: ${course.title}`,
        message: `"${course.title}" was assigned to ${teams.map((t) => t.name).join(", ")} (${memberIds.length} member(s)).`,
        details: { course: course.title, teams: teams.map((t) => t.name).join(", "), members: memberIds.length },
      }).catch(() => {});

      return NextResponse.json({ success: true, data: assignments });
    }

    const result = await courseTeamService.unassign(id, teamIds);
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update team assignments";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
