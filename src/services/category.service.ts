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
  }) {
    const existing = await categoryRepository.findByName(data.name);
    if (existing) throw new Error("Category name already exists");
    return categoryRepository.create({
      name: data.name,
      description: data.description,
      color: data.color,
      sortOrder: data.sortOrder ?? 0,
    });
  }

  async update(
    id: string,
    data: {
      name?: string;
      description?: string;
      color?: string;
      sortOrder?: number;
    }
  ) {
    const category = await categoryRepository.findById(id);
    if (!category) throw new Error("Category not found");

    if (data.name && data.name !== category.name) {
      const existing = await categoryRepository.findByName(data.name);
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

  async list(params: { page?: number; pageSize?: number; search?: string }) {
    return categoryRepository.findMany(params);
  }

  async count() {
    return categoryRepository.count();
  }
}

export const categoryService = new CategoryService();
