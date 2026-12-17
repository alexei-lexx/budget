import { type Mocked, vi } from "vitest";
import { CategoryRepository } from "../../ports/repositories/category-repository";

/**
 * Mock category repository for testing
 */
export const createMockCategoryRepository = (): Mocked<CategoryRepository> => ({
  findManyByUserId: vi.fn(),
  findManyWithArchivedByUserId: vi.fn(),
  findOneById: vi.fn(),
  findOneWithArchivedById: vi.fn(),
  findManyWithArchivedByIds: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
});
