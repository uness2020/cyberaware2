import { prisma } from "@/lib/prisma";

export class QuizAttemptRepository {
  async create(data: {
    userId: string;
    quizId: string;
    score: number;
    totalPoints: number;
    answers: string;
    passed: boolean;
  }) {
    return prisma.quizAttempt.create({
      data: {
        ...data,
        completedAt: new Date(),
      },
      include: {
        quiz: { select: { id: true, title: true, passingScore: true } },
      },
    });
  }

  async findByUserAndQuiz(userId: string, quizId: string) {
    return prisma.quizAttempt.findMany({
      where: { userId, quizId },
      include: {
        quiz: { select: { id: true, title: true, passingScore: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async findByUser(userId: string) {
    return prisma.quizAttempt.findMany({
      where: { userId },
      include: {
        quiz: {
          select: { id: true, title: true, passingScore: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async count(where?: Record<string, unknown>) {
    return prisma.quizAttempt.count({ where });
  }

  async countByQuiz(quizId: string) {
    return prisma.quizAttempt.count({ where: { quizId } });
  }

  async countPassed(quizId: string) {
    return prisma.quizAttempt.count({
      where: { quizId, passed: true },
    });
  }

  async getAttemptCount(userId: string, quizId: string) {
    return prisma.quizAttempt.count({
      where: { userId, quizId },
    });
  }

  async findById(id: string) {
    return prisma.quizAttempt.findUnique({
      where: { id },
      include: {
        quiz: {
          include: {
            questions: { orderBy: { sortOrder: "asc" } },
          },
        },
        user: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }
}

export const quizAttemptRepository = new QuizAttemptRepository();
