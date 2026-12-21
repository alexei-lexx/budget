import { type Mocked, vi } from "vitest";
import { AccountService } from "../../ports/services/account-service";

export const createMockAccountService = (): Mocked<AccountService> => ({
  findMany: vi.fn(),
  findManyWithArchivedByIds: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
});
