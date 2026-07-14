import { teamRepository } from "@/repositories/team.repository";

export class TeamService {
  async getById(id: string) {
    const team = await teamRepository.findById(id);
    if (!team) throw new Error("Team not found");
    return team;
  }

  async create(data: {
    name: string;
    description?: string;
    department?: string;
    managerId: string;
  }) {
    return teamRepository.create({
      name: data.name,
      description: data.description,
      department: data.department,
      manager: { connect: { id: data.managerId } },
    });
  }

  async update(id: string, data: {
    name?: string;
    description?: string;
    department?: string;
    managerId?: string;
  }) {
    const team = await teamRepository.findById(id);
    if (!team) throw new Error("Team not found");

    const updateData: Record<string, unknown> = {};
    if (data.name) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.department !== undefined) updateData.department = data.department;
    if (data.managerId) updateData.manager = { connect: { id: data.managerId } };

    return teamRepository.update(id, updateData);
  }

  async delete(id: string) {
    const team = await teamRepository.findById(id);
    if (!team) throw new Error("Team not found");
    return teamRepository.delete(id);
  }

  async list(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    managerId?: string;
  }) {
    return teamRepository.findMany(params);
  }

  async addMember(teamId: string, userId: string) {
    return teamRepository.addMember(teamId, userId);
  }

  async removeMember(teamId: string, userId: string) {
    return teamRepository.removeMember(teamId, userId);
  }

  async count() {
    return teamRepository.count();
  }
}

export const teamService = new TeamService();
