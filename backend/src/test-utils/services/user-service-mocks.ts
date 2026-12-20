import { type Mocked, vi } from "vitest";
import { UserService } from "../../ports/services/user-service";

export const createMockUserService = (): Mocked<UserService> => ({
  getByEmail: vi.fn(),
  getByMcpToken: vi.fn(),
  getSettings: vi.fn(),
  findMany: vi.fn(),
  findOrCreateByEmail: vi.fn(),
  updateSettings: vi.fn(),
  regenerateMcpToken: vi.fn(),
});
