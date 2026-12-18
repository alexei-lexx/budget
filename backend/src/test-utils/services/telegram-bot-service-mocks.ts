import { type Mocked, vi } from "vitest";
import { TelegramBotService } from "../../ports/services/telegram-bot-service";

export const createMockTelegramBotService = (): Mocked<TelegramBotService> => ({
  findOneConnected: vi.fn(),
  test: vi.fn(),
  connect: vi.fn(),
  disconnect: vi.fn(),
  acceptMessage: vi.fn(),
});
