import { type Mocked, vi } from "vitest";
import { BackgroundJobDispatcher } from "../../ports/providers/background-job-dispatcher";

export const createMockBackgroundJobDispatcher =
  (): Mocked<BackgroundJobDispatcher> => ({
    dispatch: vi.fn(),
  });
