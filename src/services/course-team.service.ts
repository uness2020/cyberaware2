import { prisma } from "@/lib/prisma";

export class CourseTeamService {
  async assign(courseId: string, teamIds: string[], opts?: { required?: boolean; deadline?: Date | null }) {
    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) throw new Error("Course not found");

    const teams = await prisma.team.findMany({ where: { id: { in: teamIds } } });
    if (teams.length !== teamIds.length) throw new Error("One or more teams not found");

    const results = [];
    for (const team of teams) {
      const assignment = await prisma.courseTeam.upsert({
        where: { courseId_teamId: { courseId, teamId: team.id } },
        update: {
          required: opts?.required ?? undefined,
          deadline: opts?.deadline !== undefined ? opts.deadline : undefined,
        },
        create: {
          courseId,
          teamId: team.id,
          required: opts?.required ?? false,
          deadline: opts?.deadline ?? null,
        },
      });
      results.push(assignment);
    }
    return results;
  }

  async unassign(courseId: string, teamIds: string[]) {
    return prisma.courseTeam.deleteMany({
      where: { courseId, teamId: { in: teamIds } },
    });
  }

  async getByCourse(courseId: string) {
    return prisma.courseTeam.findMany({
      where: { courseId },
      include: { team: { select: { id: true, name: true, department: true, _count: { select: { members: true } } } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async getByTeam(teamId: string) {
    return prisma.courseTeam.findMany({
      where: { teamId },
      include: { course: { select: { id: true, title: true, contentType: true, difficulty: true } } },
    });
  }

  async getAssignedCourseTeamIds(courseId: string): Promise<string[]> {
    const assignments = await prisma.courseTeam.findMany({
      where: { courseId },
      select: { teamId: true },
    });
    return assignments.map((a) => a.teamId);
  }
}

export const courseTeamService = new CourseTeamService();
