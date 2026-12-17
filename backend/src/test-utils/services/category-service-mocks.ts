import { type Mocked, vi } from "vitest";
import { CategoryService } from "../../ports/services/category-service";

export const createMockCategoryService = (): Mocked<CategoryService> => ({
  findMany: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
});
