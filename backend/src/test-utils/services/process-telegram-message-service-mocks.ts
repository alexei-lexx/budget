import { type Mocked, vi } from "vitest";
import { ProcessTelegramMessageService } from "../../ports/services/process-telegram-message-service";

export const createMockProcessTelegramMessageService =
  (): Mocked<ProcessTelegramMessageService> => ({
    call: vi.fn(),
  });
