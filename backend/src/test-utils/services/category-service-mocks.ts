import { type Mocked, vi } from "vitest";
import { CategoryService } from "../../ports/services/category-service";

export const createMockCategoryService = (): Mocked<CategoryService> => ({
  findManyWithKeywords: vi.fn(),
  findMany: vi.fn(),
  findManyWithArchivedByIds: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
});
