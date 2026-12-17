import { type Mocked, vi } from "vitest";
import { ChatMessageRepository } from "../../ports/repositories/chat-message-repository";

export const createMockChatMessageRepository =
  (): Mocked<ChatMessageRepository> => ({
    findManyRecentBySessionId: vi.fn(),
    create: vi.fn(),
  });
