import { userRepository } from "@/repositories/user.repository";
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
  }) {
    const existing = await userRepository.findByEmail(data.email);
    if (existing) throw new Error("Email already exists");

    const hashedPassword = await hashPassword(data.password);

    return userRepository.create({
      email: data.email,
      passwordHash: hashedPassword,
      firstName: data.firstName,
      lastName: data.lastName,
      role: { connect: { id: data.roleId } },
      phone: data.phone,
      jobTitle: data.jobTitle,
      department: data.department,
    });
  }

  async update(id: string, data: Record<string, unknown>) {
    const user = await userRepository.findById(id);
    if (!user) throw new Error("User not found");

    if (data.passwordHash) {
      data.passwordHash = await hashPassword(data.passwordHash as string);
    }

    return userRepository.update(id, data);
  }

  async delete(id: string) {
    const user = await userRepository.findById(id);
    if (!user) throw new Error("User not found");
    return userRepository.delete(id);
  }

  async list(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
    roleId?: string;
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
  }) {
    return userRepository.update(id, data);
  }
}

export const userService = new UserService();
