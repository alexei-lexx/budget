import { type Mocked, vi } from "vitest";
import { AssistantChatService } from "../../services/assistant-chat-service";

export const createMockAssistantChatService =
  (): Mocked<AssistantChatService> => ({
    call: vi.fn(),
  });
