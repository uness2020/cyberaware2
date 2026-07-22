import { teamRepository } from "@/repositories/team.repository";
import { activityRepository } from "@/repositories/activity.repository";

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
    trainingLevel?: string;
    managerId: string;
    createdBy?: string;
    tenantId: string;
  }) {
    const team = await teamRepository.create({
      name: data.name,
      description: data.description,
      department: data.department,
      trainingLevel: data.trainingLevel || "BEGINNER",
      manager: { connect: { id: data.managerId } },
      tenant: { connect: { id: data.tenantId } },
    });

    if (data.createdBy) {
      await activityRepository.create({
        userId: data.createdBy,
        action: "TEAM_CREATED",
        details: `Created team "${data.name}"`,
      });
    }

    return team;
  }

  async update(id: string, data: {
    name?: string;
    description?: string;
    department?: string;
    trainingLevel?: string;
    managerId?: string;
  }, updatedBy?: string) {
    const team = await teamRepository.findById(id);
    if (!team) throw new Error("Team not found");

    const updateData: Record<string, unknown> = {};
    if (data.name) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.department !== undefined) updateData.department = data.department;
    if (data.trainingLevel) updateData.trainingLevel = data.trainingLevel;
    if (data.managerId) updateData.manager = { connect: { id: data.managerId } };

    const updated = await teamRepository.update(id, updateData);

    if (updatedBy) {
      await activityRepository.create({
        userId: updatedBy,
        action: "TEAM_UPDATED",
        details: `Updated team "${team.name}"`,
      });
    }

    return updated;
  }

  async delete(id: string, deletedBy?: string) {
    const team = await teamRepository.findById(id);
    if (!team) throw new Error("Team not found");

    const deleted = await teamRepository.delete(id);

    if (deletedBy) {
      await activityRepository.create({
        userId: deletedBy,
        action: "TEAM_DELETED",
        details: `Deleted team "${team.name}"`,
      });
    }

    return deleted;
  }

  async list(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    managerId?: string;
    tenantId: string;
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
