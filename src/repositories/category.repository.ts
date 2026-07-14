import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export class CategoryRepository {
  async findById(id: string) {
    return prisma.category.findUnique({
      where: { id },
      include: {
        _count: { select: { courses: true } },
      },
    });
  }

  async findByName(name: string, tenantId: string) {
    return prisma.category.findUnique({ where: { tenantId_name: { tenantId, name } } });
  }

  async create(data: Prisma.CategoryCreateInput) {
    return prisma.category.create({
      data,
      include: { _count: { select: { courses: true } } },
    });
  }

  async update(id: string, data: Prisma.CategoryUpdateInput) {
    return prisma.category.update({
      where: { id },
      data,
      include: { _count: { select: { courses: true } } },
    });
  }

  async delete(id: string) {
    return prisma.category.delete({ where: { id } });
  }

  async findMany(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    tenantId: string;
  }) {
    const { page = 1, pageSize = 50, search, tenantId } = params;
    const skip = (page - 1) * pageSize;

    const where: Prisma.CategoryWhereInput = { tenantId };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.category.findMany({
        where,
        skip,
        take: pageSize,
        include: { _count: { select: { courses: true } } },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.category.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async count(tenantId?: string) {
    return prisma.category.count({ where: tenantId ? { tenantId } : undefined });
  }
}

export const categoryRepository = new CategoryRepository();
