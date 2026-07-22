import { prisma } from "@/lib/prisma";

export class EnrollmentRepository {
  async findOrCreate(userId: string, courseId: string) {
    const existing = await prisma.courseEnrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
      include: {
        course: {
          include: {
            category: true,
            _count: { select: { quizzes: true } },
          },
        },
      },
    });

    if (existing) return existing;

    return prisma.courseEnrollment.create({
      data: {
        userId,
        courseId,
        status: "IN_PROGRESS",
        startedAt: new Date(),
        lastAccessedAt: new Date(),
      },
      include: {
        course: {
          include: {
            category: true,
            _count: { select: { quizzes: true } },
          },
        },
      },
    });
  }

  async updateProgress(userId: string, courseId: string, progress: number) {
    const status = progress >= 100 ? "COMPLETED" : "IN_PROGRESS";
    const updateData: Record<string, unknown> = {
      progress,
      status,
      lastAccessedAt: new Date(),
    };
    if (status === "COMPLETED") {
      updateData.completedAt = new Date();
    }

    return prisma.courseEnrollment.update({
      where: { userId_courseId: { userId, courseId } },
      data: updateData,
    });
  }

  async findByUser(userId: string) {
    return prisma.courseEnrollment.findMany({
      where: { userId, course: { status: { not: "ARCHIVED" } } },
      include: {
        course: {
          include: {
            category: { select: { id: true, name: true, color: true } },
            _count: { select: { quizzes: true } },
          },
        },
      },
      orderBy: { lastAccessedAt: "desc" },
    });
  }

  async findByCourse(courseId: string) {
    return prisma.courseEnrollment.findMany({
      where: { courseId },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });
  }

  async count(where?: Record<string, unknown>) {
    return prisma.courseEnrollment.count({ where });
  }
}

export const enrollmentRepository = new EnrollmentRepository();
