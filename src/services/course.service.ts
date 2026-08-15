import { courseRepository } from "@/repositories/course.repository";
import { enrollmentRepository } from "@/repositories/enrollment.repository";
import { userRepository } from "@/repositories/user.repository";
import { prisma } from "@/lib/prisma";

export class CourseService {
  async getById(id: string) {
    const course = await courseRepository.findById(id);
    if (!course) throw new Error("Course not found");
    return course;
  }

  async create(data: {
    title: string;
    description?: string;
    content?: string;
    contentType?: string;
    status?: string;
    difficulty?: string;
    required?: boolean;
    sortOrder?: number;
    thumbnailUrl?: string;
    videoUrl?: string;
    pdfUrl?: string;
    estimatedMinutes?: number;
    deadlineDays?: number | null;
    categoryId?: string | null;
    tenantId: string;
    createdById?: string;
  }) {
    const course = await courseRepository.create({
      title: data.title,
      description: data.description,
      content: data.content,
      contentType: data.contentType ?? "ARTICLE",
      status: data.status ?? "DRAFT",
      difficulty: data.difficulty ?? "BEGINNER",
      required: data.required ?? false,
      sortOrder: data.sortOrder ?? 0,
      thumbnailUrl: data.thumbnailUrl,
      videoUrl: data.videoUrl,
      pdfUrl: data.pdfUrl,
      estimatedMinutes: data.estimatedMinutes ?? 15,
      deadlineDays: data.deadlineDays ?? undefined,
      category: data.categoryId
        ? { connect: { id: data.categoryId } }
        : undefined,
      tenant: { connect: { id: data.tenantId } },
    });

    if (data.createdById) {
      prisma.activity.create({
        data: { userId: data.createdById, action: "COURSE_CREATED", details: `Created course "${data.title}"`, entityType: "COURSE", entityId: course.id },
      }).catch(() => {});
    }

    return course;
  }

  async update(
    id: string,
    data: Record<string, unknown>
  ) {
    const course = await courseRepository.findById(id);
    if (!course) throw new Error("Course not found");

    const updateData: Record<string, unknown> = {};
    if (data.title) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.content !== undefined) updateData.content = data.content;
    if (data.contentType) updateData.contentType = data.contentType;
    if (data.status) updateData.status = data.status;
    if (data.difficulty) updateData.difficulty = data.difficulty;
    if (data.required !== undefined) updateData.required = data.required;
    if (data.sortOrder !== undefined) updateData.sortOrder = data.sortOrder;
    if (data.thumbnailUrl !== undefined) updateData.thumbnailUrl = data.thumbnailUrl;
    if (data.videoUrl !== undefined) updateData.videoUrl = data.videoUrl;
    if (data.pdfUrl !== undefined) updateData.pdfUrl = data.pdfUrl;
    if (data.estimatedMinutes !== undefined) updateData.estimatedMinutes = data.estimatedMinutes;
    if (data.deadlineDays !== undefined) updateData.deadlineDays = data.deadlineDays;
    if (data.categoryId !== undefined) {
      updateData.category = data.categoryId
        ? { connect: { id: data.categoryId as string } }
        : { disconnect: true };
    }

    if (data.updatedById) {
      prisma.activity.create({
        data: { userId: data.updatedById as string, action: "COURSE_UPDATED", details: `Updated course "${course.title}"`, entityType: "COURSE", entityId: id },
      }).catch(() => {});
    }

    return courseRepository.update(id, updateData);
  }

  async delete(id: string, deletedById?: string) {
    const course = await courseRepository.findById(id);
    if (!course) throw new Error("Course not found");

    if (deletedById) {
      prisma.activity.create({
        data: { userId: deletedById, action: "COURSE_DELETED", details: `Deleted course "${course.title}"`, entityType: "COURSE", entityId: id },
      }).catch(() => {});
    }

    return courseRepository.delete(id);
  }

  async list(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
    categoryId?: string;
    required?: boolean;
    difficulty?: string;
    tenantId: string;
  }) {
    return courseRepository.findMany(params);
  }

  async enroll(userId: string, courseId: string) {
    const course = await courseRepository.findById(courseId);
    if (!course) throw new Error("Course not found");
    const enrollment = await enrollmentRepository.findOrCreate(userId, courseId);

    const fullUser = await userRepository.findById(userId);
    if (fullUser) {
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      import("@/services/email.service").then(({ emailService }) =>
        emailService.sendEnrollmentEmail(fullUser.email, course.title, `${baseUrl}/dashboard/courses/${courseId}`).catch(() => {})
      );
    }

    import("@/services/gamification.service").then(({ gamificationService }) =>
      gamificationService.awardXP(userId, 25, "Course enrolled").then(() =>
        gamificationService.updateChallengeProgress(userId, "course_view", 1)
      ).catch(() => {})
    );

    prisma.notification.create({
      data: { userId, title: "Course Enrollment", message: `You have been enrolled in "${course.title}".`, type: "INFO" },
    }).catch(() => {});

    prisma.activity.create({
      data: { userId, action: "COURSE_ENROLLED", details: `Enrolled in "${course.title}"`, entityType: "COURSE", entityId: courseId },
    }).catch(() => {});

    if (fullUser) {
      import("@/services/webhook.service").then(({ webhookService }) =>
        webhookService.dispatch(fullUser.tenantId, "COURSE_ASSIGNED", {
          event: "COURSE_ASSIGNED",
          title: `New course assigned: ${course.title}`,
          message: `${fullUser.firstName} ${fullUser.lastName} was enrolled in "${course.title}".`,
          details: { course: course.title, user: `${fullUser.firstName} ${fullUser.lastName}` },
        }).catch(() => {})
      );
    }

    return enrollment;
  }

  async updateProgress(userId: string, courseId: string, progress: number) {
    return enrollmentRepository.updateProgress(userId, courseId, progress);
  }

  async getEnrollments(userId: string) {
    return enrollmentRepository.findByUser(userId);
  }

  async getEnrollmentStats(courseId: string) {
    const enrollments = await enrollmentRepository.findByCourse(courseId);
    return {
      total: enrollments.length,
      completed: enrollments.filter((e) => e.status === "COMPLETED").length,
      inProgress: enrollments.filter((e) => e.status === "IN_PROGRESS").length,
      notStarted: enrollments.filter((e) => e.status === "NOT_STARTED").length,
    };
  }

  async count(where?: Record<string, unknown>) {
    return courseRepository.count(where);
  }
}

export const courseService = new CourseService();
