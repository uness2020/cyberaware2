import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export class QuizRepository {
  async findById(id: string) {
    return prisma.quiz.findUnique({
      where: { id },
      include: {
        course: { select: { id: true, title: true } },
        questions: {
          orderBy: { sortOrder: "asc" },
        },
        _count: { select: { attempts: true } },
      },
    });
  }

  async findByIdForTaking(id: string) {
    return prisma.quiz.findUnique({
      where: { id, status: "PUBLISHED" },
      include: {
        course: { select: { id: true, title: true } },
        questions: {
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            text: true,
            type: true,
            options: true,
            points: true,
            sortOrder: true,
          },
        },
      },
    });
  }

  async create(data: Prisma.QuizCreateInput) {
    return prisma.quiz.create({
      data,
      include: { course: { select: { id: true, title: true } } },
    });
  }

  async update(id: string, data: Prisma.QuizUpdateInput) {
    return prisma.quiz.update({
      where: { id },
      data,
      include: { course: { select: { id: true, title: true } } },
    });
  }

  async delete(id: string) {
    return prisma.quiz.delete({ where: { id } });
  }

  async findMany(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
    courseId?: string;
  }) {
    const { page = 1, pageSize = 10, search, status, courseId } = params;
    const skip = (page - 1) * pageSize;

    const where: Prisma.QuizWhereInput = {};
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
      ];
    }
    if (status) where.status = status;
    if (courseId) where.courseId = courseId;

    const [items, total] = await Promise.all([
      prisma.quiz.findMany({
        where,
        skip,
        take: pageSize,
        include: {
          course: { select: { id: true, title: true } },
          _count: { select: { questions: true, attempts: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.quiz.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async count(where?: Prisma.QuizWhereInput) {
    return prisma.quiz.count({ where });
  }
}

export const quizRepository = new QuizRepository();
