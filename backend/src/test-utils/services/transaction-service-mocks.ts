import { type Mocked, vi } from "vitest";
import { TransactionService } from "../../ports/services/transaction-service";

export const createMockTransactionService = (): Mocked<TransactionService> => ({
  getById: vi.fn(),
  findManyPaginated: vi.fn(),
  count: vi.fn(),
  computePatterns: vi.fn(),
  searchDescriptions: vi.fn(),
  create: vi.fn(),
  createCompound: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
});
