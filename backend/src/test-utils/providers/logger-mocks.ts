import { type Mocked, vi } from "vitest";
import { Logger } from "../../ports/providers/logger";

export const createMockLogger = (): Mocked<Logger> => ({
  error: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
});
