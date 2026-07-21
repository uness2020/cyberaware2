import { prisma } from "@/lib/prisma";

export class AdaptiveService {
  async getUserGoals(userId: string) {
    return prisma.learningGoal.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  }

  async createGoal(userId: string, data: { title: string; description?: string; targetDate?: string; target?: number }) {
    return prisma.learningGoal.create({
      data: {
        userId,
        title: data.title,
        description: data.description,
        targetDate: data.targetDate ? new Date(data.targetDate) : undefined,
        target: data.target || 100,
      },
    });
  }

  async updateGoal(goalId: string, userId: string, data: Record<string, unknown>) {
    const goal = await prisma.learningGoal.findFirst({ where: { id: goalId, userId } });
    if (!goal) throw new Error("Goal not found");
    const updateData: Record<string, unknown> = {};
    if (data.title) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.targetDate !== undefined) updateData.targetDate = data.targetDate ? new Date(data.targetDate as string) : null;
    if (data.progress !== undefined) updateData.progress = data.progress;
    if (data.target !== undefined) updateData.target = data.target;
    if (data.status) updateData.status = data.status;
    return prisma.learningGoal.update({ where: { id: goalId }, data: updateData });
  }

  async deleteGoal(goalId: string, userId: string) {
    const goal = await prisma.learningGoal.findFirst({ where: { id: goalId, userId } });
    if (!goal) throw new Error("Goal not found");
    return prisma.learningGoal.delete({ where: { id: goalId } });
  }

  async getLearningPaths(tenantId: string, difficulty?: string) {
    return prisma.learningPath.findMany({
      where: { tenantId, ...(difficulty ? { difficulty } : {}) },
      include: {
        items: { include: { course: { select: { id: true, title: true, difficulty: true, thumbnailUrl: true } } }, orderBy: { sortOrder: "asc" } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async getLearningPath(pathId: string) {
    const path = await prisma.learningPath.findUnique({
      where: { id: pathId },
      include: {
        items: {
          include: { course: { select: { id: true, title: true, description: true, difficulty: true, contentType: true, thumbnailUrl: true, estimatedMinutes: true } } },
          orderBy: { sortOrder: "asc" },
        },
      },
    });
    if (!path) throw new Error("Learning path not found");
    return path;
  }

  async createPath(tenantId: string, data: { title: string; description?: string; difficulty?: string; courseIds: string[] }) {
    return prisma.learningPath.create({
      data: {
        tenantId,
        title: data.title,
        description: data.description,
        difficulty: data.difficulty || "BEGINNER",
        items: {
          create: data.courseIds.map((courseId, index) => ({ courseId, sortOrder: index + 1 })),
        },
      },
      include: { items: true },
    });
  }

  async getWeakTopics(userId: string) {
    const analytics = await prisma.learningAnalytics.findMany({
      where: { userId },
      orderBy: { score: "asc" },
    });

    const weakTopics = analytics.filter((a) => a.score < 70).map((a) => ({
      topic: a.topic,
      score: a.score,
      attempts: a.attempts,
      weakPoints: a.weakPoints ? JSON.parse(a.weakPoints) : [],
    }));

    const attempts = await prisma.quizAttempt.findMany({
      where: { userId },
      include: { quiz: { select: { title: true, courseId: true, course: { select: { title: true, categoryId: true, category: { select: { name: true } } } } } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const categoryScores: Record<string, { total: number; passed: number; name: string }> = {};
    for (const attempt of attempts) {
      const catName = attempt.quiz.course?.category?.name || "Uncategorized";
      if (!categoryScores[catName]) categoryScores[catName] = { total: 0, passed: 0, name: catName };
      categoryScores[catName].total++;
      if (attempt.passed) categoryScores[catName].passed++;
    }

    const weakCategories = Object.values(categoryScores)
      .filter((c) => c.total > 0)
      .map((c) => ({ ...c, passRate: Math.round((c.passed / c.total) * 100) }))
      .sort((a, b) => a.passRate - b.passRate);

    return { weakTopics, weakCategories };
  }

  async getRecommendations(userId: string) {
    const enrollments = await prisma.courseEnrollment.findMany({
      where: { userId },
      select: { courseId: true, status: true },
    });
    const enrolledIds = new Set(enrollments.map((e) => e.courseId));
    const completedIds = new Set(enrollments.filter((e) => e.status === "COMPLETED").map((e) => e.courseId));

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { trainingLevel: true } });
    const levels = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
    const maxLevelIndex = levels.indexOf(user?.trainingLevel || "BEGINNER");

    const availableCourses = await prisma.course.findMany({
      where: {
        status: "PUBLISHED",
        id: { notIn: Array.from(enrolledIds) },
        difficulty: { in: levels.slice(0, maxLevelIndex + 1) },
      },
      include: { category: { select: { name: true, color: true } } },
      orderBy: [{ required: "desc" }, { sortOrder: "asc" }],
      take: 10,
    });

    const inProgress = enrollments
      .filter((e) => e.status === "IN_PROGRESS")
      .map((e) => e.courseId);

    return { recommended: availableCourses, inProgressCount: inProgress.length, completedCount: completedIds.size };
  }

  async getLearningAnalytics(userId: string) {
    return prisma.learningAnalytics.findMany({
      where: { userId },
      orderBy: { lastAttemptAt: "desc" },
    });
  }

  async recordAnalytics(userId: string, topic: string, score: number) {
    const existing = await prisma.learningAnalytics.findUnique({
      where: { userId_topic: { userId, topic } },
    });

    if (existing) {
      const newScore = Math.round((existing.score * existing.attempts + score) / (existing.attempts + 1));
      return prisma.learningAnalytics.update({
        where: { id: existing.id },
        data: { score: newScore, attempts: { increment: 1 }, lastAttemptAt: new Date() },
      });
    }

    return prisma.learningAnalytics.create({
      data: { userId, topic, score, attempts: 1 },
    });
  }
}

export const adaptiveService = new AdaptiveService();
