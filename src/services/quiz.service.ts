import { prisma } from "@/lib/prisma";
import { quizRepository } from "@/repositories/quiz.repository";
import { quizAttemptRepository } from "@/repositories/quiz-attempt.repository";
import { enrollmentRepository } from "@/repositories/enrollment.repository";
import { userRepository } from "@/repositories/user.repository";
import type { GamificationService } from "@/services/gamification.service";

let _gamificationService: GamificationService | null = null;
async function getGamificationService(): Promise<GamificationService> {
  if (!_gamificationService) {
    _gamificationService = (await import("@/services/gamification.service")).gamificationService;
  }
  return _gamificationService;
}

export class QuizService {
  async getById(id: string) {
    const quiz = await quizRepository.findById(id);
    if (!quiz) throw new Error("Quiz not found");
    return quiz;
  }

  async getByIdForTaking(id: string) {
    const quiz = await quizRepository.findByIdForTaking(id);
    if (!quiz) throw new Error("Quiz not found or not published");
    return quiz;
  }

  async create(data: {
    title: string;
    description?: string;
    passingScore?: number;
    timeLimitMinutes?: number | null;
    randomizeQuestions?: boolean;
    maxAttempts?: number;
    status?: string;
    courseId?: string | null;
  }) {
    return quizRepository.create({
      title: data.title,
      description: data.description,
      passingScore: data.passingScore ?? 70,
      timeLimitMinutes: data.timeLimitMinutes ?? undefined,
      randomizeQuestions: data.randomizeQuestions ?? false,
      maxAttempts: data.maxAttempts ?? 3,
      status: data.status ?? "DRAFT",
      course: data.courseId
        ? { connect: { id: data.courseId } }
        : undefined,
    });
  }

  async update(id: string, data: Record<string, unknown>) {
    const quiz = await quizRepository.findById(id);
    if (!quiz) throw new Error("Quiz not found");

    const updateData: Record<string, unknown> = {};
    if (data.title) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.passingScore !== undefined) updateData.passingScore = data.passingScore;
    if (data.timeLimitMinutes !== undefined) updateData.timeLimitMinutes = data.timeLimitMinutes;
    if (data.randomizeQuestions !== undefined) updateData.randomizeQuestions = data.randomizeQuestions;
    if (data.maxAttempts !== undefined) updateData.maxAttempts = data.maxAttempts;
    if (data.status) updateData.status = data.status;
    if (data.courseId !== undefined) {
      updateData.course = data.courseId
        ? { connect: { id: data.courseId as string } }
        : { disconnect: true };
    }

    return quizRepository.update(id, updateData);
  }

  async delete(id: string) {
    const quiz = await quizRepository.findById(id);
    if (!quiz) throw new Error("Quiz not found");
    return quizRepository.delete(id);
  }

  async list(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
    courseId?: string;
  }) {
    return quizRepository.findMany(params);
  }

  async addQuestion(
    quizId: string,
    data: {
      text: string;
      type?: string;
      options: string[];
      correctAnswer: string;
      explanation?: string;
      points?: number;
      sortOrder?: number;
    }
  ) {
    const quiz = await quizRepository.findById(quizId);
    if (!quiz) throw new Error("Quiz not found");

    return prisma.question.create({
      data: {
        quizId,
        text: data.text,
        type: data.type ?? "MULTIPLE_CHOICE",
        options: JSON.stringify(data.options),
        correctAnswer: data.correctAnswer,
        explanation: data.explanation,
        points: data.points ?? 1,
        sortOrder: data.sortOrder ?? quiz.questions.length + 1,
      },
    });
  }

  async updateQuestion(
    questionId: string,
    data: {
      text?: string;
      type?: string;
      options?: string[];
      correctAnswer?: string;
      explanation?: string;
      points?: number;
      sortOrder?: number;
    }
  ) {
    const updateData: Record<string, unknown> = {};
    if (data.text) updateData.text = data.text;
    if (data.type) updateData.type = data.type;
    if (data.options) updateData.options = JSON.stringify(data.options);
    if (data.correctAnswer) updateData.correctAnswer = data.correctAnswer;
    if (data.explanation !== undefined) updateData.explanation = data.explanation;
    if (data.points !== undefined) updateData.points = data.points;
    if (data.sortOrder !== undefined) updateData.sortOrder = data.sortOrder;

    return prisma.question.update({
      where: { id: questionId },
      data: updateData,
    });
  }

  async deleteQuestion(questionId: string) {
    return prisma.question.delete({ where: { id: questionId } });
  }

  async submitAttempt(
    userId: string,
    quizId: string,
    answers: Record<string, string>
  ) {
    const quiz = await prisma.quiz.findUnique({
      where: { id: quizId, status: "PUBLISHED" },
      include: { questions: true },
    });
    if (!quiz) throw new Error("Quiz not found or not published");

    const attemptCount = await quizAttemptRepository.getAttemptCount(
      userId,
      quizId
    );
    if (attemptCount >= quiz.maxAttempts) {
      throw new Error(
        `Maximum attempts (${quiz.maxAttempts}) reached for this quiz`
      );
    }

    let score = 0;
    let totalPoints = 0;

    for (const question of quiz.questions) {
      totalPoints += question.points;
      const userAnswer = answers[question.id];
      if (userAnswer === question.correctAnswer) {
        score += question.points;
      }
    }

    const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
    const passed = percentage >= quiz.passingScore;

    const attempt = await quizAttemptRepository.create({
      userId,
      quizId,
      score: percentage,
      totalPoints,
      answers: JSON.stringify(answers),
      passed,
    });

    if (quiz.courseId && passed) {
      const enrollments = await enrollmentRepository.findByUser(userId);
      const enrollment = enrollments.find(
        (e) => e.courseId === quiz.courseId
      );
      if (enrollment && enrollment.status !== "COMPLETED") {
        const courseQuizzes = await prisma.quiz.findMany({
          where: { courseId: quiz.courseId, status: "PUBLISHED" },
          include: {
            attempts: {
              where: { userId, passed: true },
              take: 1,
            },
          },
        });
        const passedQuizzes = courseQuizzes.filter(
          (q) => q.attempts.length > 0
        ).length;
        const progress = Math.round(
          (passedQuizzes / courseQuizzes.length) * 100
        );
        await enrollmentRepository.updateProgress(
          userId,
          quiz.courseId,
          progress
        );
      }
    }

    const fullUser = await userRepository.findById(userId);
    if (fullUser) {
      import("@/services/email.service").then(({ emailService }) =>
        emailService.sendQuizResultEmail(fullUser.email, quiz.title, score, totalPoints, passed).catch(() => {})
      );

      getGamificationService().then(async (gamificationService) => {
        await gamificationService.awardXP(userId, passed ? 100 : 25, `Quiz ${passed ? "passed" : "attempted"}: ${quiz.title}`);
        await gamificationService.updateChallengeProgress(userId, "quiz_pass", passed ? 1 : 0);
        await gamificationService.updateStreak(userId);
        await gamificationService.updateWeeklyGoalProgress(userId, "quizzes", 1);
        await gamificationService.checkAndAwardBadges(userId);
      }).catch(() => {});

      prisma.notification.create({
        data: {
          userId,
          title: `Quiz ${passed ? "Passed!" : "Result"}`,
          message: `You ${passed ? "passed" : "completed"} "${quiz.title}" with a score of ${percentage}%.`,
          type: passed ? "SUCCESS" : "INFO",
        },
      }).catch(() => {});

      prisma.activity.create({
        data: { userId, action: "QUIZ_SUBMITTED", details: `Submitted "${quiz.title}" — Score: ${percentage}% (${passed ? "Passed" : "Failed"})`, entityType: "QUIZ", entityId: quizId },
      }).catch(() => {});

      import("@/services/webhook.service").then(({ webhookService }) =>
        webhookService.dispatch(fullUser.tenantId, "QUIZ_RESULT", {
          event: "QUIZ_RESULT",
          title: `Quiz ${passed ? "passed" : "attempted"}: ${quiz.title}`,
          message: `${fullUser.firstName} ${fullUser.lastName} scored ${percentage}% (${passed ? "Passed" : "Failed"}).`,
          details: { quiz: quiz.title, score: `${percentage}%`, result: passed ? "PASSED" : "FAILED", user: `${fullUser.firstName} ${fullUser.lastName}` },
        }).catch(() => {})
      );
    }

    return attempt;
  }

  async getAttemptHistory(userId: string, quizId: string) {
    return quizAttemptRepository.findByUserAndQuiz(userId, quizId);
  }

  async getAttemptById(id: string) {
    return quizAttemptRepository.findById(id);
  }

  async getUserAttempts(userId: string) {
    return quizAttemptRepository.findByUser(userId);
  }

  async getQuizStats(quizId: string) {
    const totalAttempts = await quizAttemptRepository.countByQuiz(quizId);
    const passedAttempts = await quizAttemptRepository.countPassed(quizId);
    return {
      totalAttempts,
      passedAttempts,
      passRate:
        totalAttempts > 0
          ? Math.round((passedAttempts / totalAttempts) * 100)
          : 0,
    };
  }

  async count(where?: Record<string, unknown>) {
    return quizRepository.count(where);
  }
}

export const quizService = new QuizService();
