import { prisma } from "@/lib/prisma";

export class CourseVersionService {
  async createVersion(courseId: string, userId: string, changeLog: string) {
    const lastVersion = await prisma.courseVersion.findFirst({
      where: { courseId },
      orderBy: { version: "desc" },
    });
    const nextVersion = (lastVersion?.version || 0) + 1;

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) throw new Error("Course not found");

    return prisma.courseVersion.create({
      data: {
        courseId,
        version: nextVersion,
        title: course.title,
        description: course.description,
        content: course.content,
        contentType: course.contentType,
        changeLog,
        publishedAt: course.status === "PUBLISHED" ? new Date() : null,
      },
    });
  }

  async getVersions(courseId: string) {
    return prisma.courseVersion.findMany({
      where: { courseId },
      orderBy: { version: "desc" },
    });
  }

  async getVersion(versionId: string) {
    return prisma.courseVersion.findUnique({
      where: { id: versionId },
      include: { course: { select: { id: true, title: true } } },
    });
  }

  async rollbackToVersion(courseId: string, versionId: string) {
    const version = await prisma.courseVersion.findUnique({ where: { id: versionId } });
    if (!version) throw new Error("Version not found");

    await prisma.course.update({
      where: { id: courseId },
      data: {
        title: version.title,
        description: version.description,
        content: version.content,
        contentType: version.contentType,
      },
    });

    return this.createVersion(courseId, "", `Rolled back to version ${version.version}`);
  }
}

export const courseVersionService = new CourseVersionService();
