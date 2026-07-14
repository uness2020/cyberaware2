import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export class TeamRepository {
  async findById(id: string) {
    return prisma.team.findUnique({
      where: { id },
      include: {
        manager: {
          select: { id: true, firstName: true, lastName: true, avatarUrl: true },
        },
        members: {
          include: {
            user: {
              select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true, status: true },
            },
          },
        },
      },
    });
  }

  async create(data: Prisma.TeamCreateInput) {
    return prisma.team.create({
      data,
      include: {
        manager: {
          select: { id: true, firstName: true, lastName: true },
        },
      },
    });
  }

  async update(id: string, data: Prisma.TeamUpdateInput) {
    return prisma.team.update({
      where: { id },
      data,
      include: {
        manager: {
          select: { id: true, firstName: true, lastName: true },
        },
      },
    });
  }

  async delete(id: string) {
    return prisma.team.delete({ where: { id } });
  }

  async findMany(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    managerId?: string;
    tenantId: string;
  }) {
    const { page = 1, pageSize = 10, search, managerId, tenantId } = params;
    const skip = (page - 1) * pageSize;

    const where: Prisma.TeamWhereInput = { tenantId };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
      ];
    }
    if (managerId) where.managerId = managerId;

    const [items, total] = await Promise.all([
      prisma.team.findMany({
        where,
        skip,
        take: pageSize,
        include: {
          manager: {
            select: { id: true, firstName: true, lastName: true, avatarUrl: true },
          },
          _count: { select: { members: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.team.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async addMember(teamId: string, userId: string) {
    return prisma.userTeam.create({
      data: { teamId, userId },
    });
  }

  async removeMember(teamId: string, userId: string) {
    return prisma.userTeam.delete({
      where: { userId_teamId: { userId, teamId } },
    });
  }

  async count(where?: Prisma.TeamWhereInput) {
    return prisma.team.count({ where });
  }
}

export const teamRepository = new TeamRepository();
