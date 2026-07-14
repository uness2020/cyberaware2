import { categoryRepository } from "@/repositories/category.repository";

export class CategoryService {
  async getById(id: string) {
    const category = await categoryRepository.findById(id);
    if (!category) throw new Error("Category not found");
    return category;
  }

  async create(data: {
    name: string;
    description?: string;
    color?: string;
    sortOrder?: number;
    tenantId: string;
  }) {
    const existing = await categoryRepository.findByName(data.name, data.tenantId);
    if (existing) throw new Error("Category name already exists");
    return categoryRepository.create({
      name: data.name,
      description: data.description,
      color: data.color,
      sortOrder: data.sortOrder ?? 0,
      tenant: { connect: { id: data.tenantId } },
    });
  }

  async update(
    id: string,
    data: {
      name?: string;
      description?: string;
      color?: string;
      sortOrder?: number;
    },
    tenantId?: string
  ) {
    const category = await categoryRepository.findById(id);
    if (!category) throw new Error("Category not found");

    if (data.name && data.name !== category.name && tenantId) {
      const existing = await categoryRepository.findByName(data.name, tenantId);
      if (existing) throw new Error("Category name already exists");
    }

    return categoryRepository.update(id, data);
  }

  async delete(id: string) {
    const category = await categoryRepository.findById(id);
    if (!category) throw new Error("Category not found");
    if (category._count.courses > 0) {
      throw new Error(
        "Cannot delete category with courses. Remove courses first."
      );
    }
    return categoryRepository.delete(id);
  }

  async list(params: { page?: number; pageSize?: number; search?: string; tenantId: string }) {
    return categoryRepository.findMany(params);
  }

  async count(tenantId?: string) {
    return categoryRepository.count(tenantId);
  }
}

export const categoryService = new CategoryService();
