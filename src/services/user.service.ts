import { userRepository } from "@/repositories/user.repository";
import { activityRepository } from "@/repositories/activity.repository";
import { hashPassword } from "@/lib/auth";

export class UserService {
  async getById(id: string) {
    const user = await userRepository.findById(id);
    if (!user) throw new Error("User not found");
    return user;
  }

  async getByEmail(email: string) {
    return userRepository.findByEmail(email);
  }

  async create(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    roleId: string;
    phone?: string;
    jobTitle?: string;
    department?: string;
    createdBy?: string;
    tenantId: string;
  }) {
    const existing = await userRepository.findByEmail(data.email);
    if (existing) throw new Error("Email already exists");

    const hashedPassword = await hashPassword(data.password);

    const user = await userRepository.create({
      email: data.email,
      passwordHash: hashedPassword,
      firstName: data.firstName,
      lastName: data.lastName,
      role: { connect: { id: data.roleId } },
      phone: data.phone,
      jobTitle: data.jobTitle,
      department: data.department,
      tenant: { connect: { id: data.tenantId } },
    });

    if (data.createdBy) {
      await activityRepository.create({
        userId: data.createdBy,
        action: "USER_CREATED",
        details: `Created user ${data.email}`,
      });
    }

    return user;
  }

  async update(id: string, data: Record<string, unknown>, updatedBy?: string) {
    const user = await userRepository.findById(id);
    if (!user) throw new Error("User not found");

    if (data.passwordHash) {
      data.passwordHash = await hashPassword(data.passwordHash as string);
    }

    const updated = await userRepository.update(id, data);

    if (updatedBy) {
      await activityRepository.create({
        userId: updatedBy,
        action: "USER_UPDATED",
        details: `Updated user ${user.email}`,
      });
    }

    return updated;
  }

  async delete(id: string, deletedBy?: string) {
    const user = await userRepository.findById(id);
    if (!user) throw new Error("User not found");

    const deleted = await userRepository.delete(id);

    if (deletedBy) {
      await activityRepository.create({
        userId: deletedBy,
        action: "USER_DELETED",
        details: `Deleted user ${user.email}`,
      });
    }

    return deleted;
  }

  async list(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
    roleId?: string;
    tenantId: string;
  }) {
    return userRepository.findMany(params);
  }

  async count(where?: Record<string, unknown>) {
    return userRepository.count(where);
  }

  async updateProfile(id: string, data: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    jobTitle?: string;
    department?: string;
    avatarUrl?: string;
    notifyEmail?: boolean;
    notifyDeadline?: boolean;
    notifyQuizResult?: boolean;
    notifyFrequency?: string;
    notifyChannel?: string;
    aiProvider?: string;
  }) {
    return userRepository.update(id, data);
  }
}

export const userService = new UserService();
