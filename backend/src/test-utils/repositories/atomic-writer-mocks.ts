import { type Mocked, vi } from "vitest";
import { AtomicWriter } from "../../ports/repositories/atomic-writer";

export const createMockAtomicWriter = (): Mocked<AtomicWriter> => ({
  commit: vi.fn(),
});
