import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export class CourseRepository {
  async findById(id: string) {
    return prisma.course.findUnique({
      where: { id },
      include: {
        category: true,
        _count: {
          select: {
            enrollments: true,
            quizzes: true,
          },
        },
        quizzes: {
          select: { id: true, title: true, status: true, passingScore: true },
        },
      },
    });
  }

  async create(data: Prisma.CourseCreateInput) {
    return prisma.course.create({
      data,
      include: { category: true },
    });
  }

  async update(id: string, data: Prisma.CourseUpdateInput) {
    return prisma.course.update({
      where: { id },
      data,
      include: { category: true },
    });
  }

  async delete(id: string) {
    return prisma.course.delete({ where: { id } });
  }

  async findMany(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
    categoryId?: string;
    required?: boolean;
    difficulty?: string;
    tenantId: string;
  }) {
    const { page = 1, pageSize = 10, search, status, categoryId, required, difficulty, tenantId } = params;
    const skip = (page - 1) * pageSize;

    const where: Prisma.CourseWhereInput = { tenantId };
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
      ];
    }
    if (status) where.status = status;
    if (categoryId) where.categoryId = categoryId;
    if (required !== undefined) where.required = required;
    if (difficulty) {
      const levels = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
      const maxIndex = levels.indexOf(difficulty);
      if (maxIndex >= 0) {
        where.difficulty = { in: levels.slice(0, maxIndex + 1) };
      }
    }

    const [items, total] = await Promise.all([
      prisma.course.findMany({
        where,
        skip,
        take: pageSize,
        include: {
          category: { select: { id: true, name: true, color: true } },
          _count: { select: { enrollments: true, quizzes: true } },
        },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.course.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async count(where?: Prisma.CourseWhereInput) {
    return prisma.course.count({ where });
  }
}

export const courseRepository = new CourseRepository();
