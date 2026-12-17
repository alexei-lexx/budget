import { faker } from "@faker-js/faker";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { TelegramApiClient } from "../ports/providers/telegram-api-client";
import { TelegramBotRepository } from "../ports/repositories/telegram-bot-repository";
import { AssistantChatService } from "../ports/services/assistant-chat-service";
import { fakeTelegramBot } from "../test-utils/models/telegram-bot-fakes";
import { createMockLogger } from "../test-utils/providers/logger-mocks";
import { createMockTelegramApiClient } from "../test-utils/providers/telegram-api-client-mocks";
import { createMockTelegramBotRepository } from "../test-utils/repositories/telegram-bot-repository-mocks";
import { createMockAssistantChatService } from "../test-utils/services/assistant-chat-service-mocks";
import { Id, generateId, toId } from "../types/id";
import { ProcessTelegramMessageServiceImpl } from "./process-telegram-message-service";

describe("ProcessTelegramMessageService", () => {
  let mockAssistantChatService: Mocked<AssistantChatService>;
  let mockTelegramApiClient: Mocked<TelegramApiClient>;
  let mockTelegramBotRepository: Mocked<TelegramBotRepository>;
  let service: ProcessTelegramMessageServiceImpl;
  let chatId: number;
  let userId: Id;

  beforeEach(() => {
    mockAssistantChatService = createMockAssistantChatService();
    mockTelegramApiClient = createMockTelegramApiClient();
    mockTelegramBotRepository = createMockTelegramBotRepository();

    service = new ProcessTelegramMessageServiceImpl({
      assistantChatService: mockAssistantChatService,
      logger: createMockLogger(),
      telegramApiClient: mockTelegramApiClient,
      telegramBotRepository: mockTelegramBotRepository,
    });

    chatId = faker.number.int();
    userId = generateId();
  });

  describe("call", () => {
    // Happy path

    it("succeeds silently when no bot is connected", async () => {
      // Arrange

      // No connected bot for user
      mockTelegramBotRepository.findOneConnectedByUserId.mockResolvedValue(
        null,
      );

      // Act
      const result = await service.call({
        botId: toId("some-id"),
        chatId,
        text: "hello",
        userId,
      });

      // Assert
      expect(result).toEqual(Result.succeed(undefined));
      expect(mockTelegramApiClient.sendMessage).not.toHaveBeenCalled();
      expect(mockAssistantChatService.call).not.toHaveBeenCalled();
    });

    it("succeeds silently when connected bot id does not match incoming botId", async () => {
      // Arrange
      const bot = fakeTelegramBot();

      // Connected bot has different id than incoming message
      mockTelegramBotRepository.findOneConnectedByUserId.mockResolvedValue(bot);

      // Act
      const result = await service.call({
        botId: toId("stale-id"),
        chatId,
        text: "hello",
        userId,
      });

      // Assert
      expect(result).toEqual(Result.succeed(undefined));
      expect(mockTelegramApiClient.sendMessage).not.toHaveBeenCalled();
      expect(mockAssistantChatService.call).not.toHaveBeenCalled();
    });

    it("replies with non-text notice when text is null", async () => {
      // Arrange
      const bot = fakeTelegramBot();

      // Connected bot matches incoming message
      mockTelegramBotRepository.findOneConnectedByUserId.mockResolvedValue(bot);
      // Telegram delivers reply
      mockTelegramApiClient.sendMessage.mockResolvedValue(Result.void);

      // Act
      const result = await service.call({
        botId: bot.id,
        chatId,
        text: null,
        userId,
      });

      // Assert
      expect(result).toEqual(Result.succeed(undefined));
      expect(mockTelegramApiClient.sendMessage).toHaveBeenCalledWith({
        chatId,
        text: "I can only process text messages",
        token: bot.token,
      });
      expect(mockAssistantChatService.call).not.toHaveBeenCalled();
    });

    it("replies with assistant answer for text input", async () => {
      // Arrange
      const bot = fakeTelegramBot();
      const sessionId = toId(`${bot.id}#${chatId}`);

      // Connected bot matches incoming message
      mockTelegramBotRepository.findOneConnectedByUserId.mockResolvedValue(bot);
      // Telegram delivers reply
      mockTelegramApiClient.sendMessage.mockResolvedValue(Result.void);
      // Assistant answers question
      mockAssistantChatService.call.mockResolvedValue(
        Result.succeed({
          answer: "You spent 50 euro",
          agentTrace: [],
          sessionId,
        }),
      );

      // Act
      const result = await service.call({
        botId: bot.id,
        chatId,
        text: "How much did I spend?",
        userId,
      });

      // Assert
      expect(result).toEqual(Result.succeed(undefined));
      expect(mockAssistantChatService.call).toHaveBeenCalledWith(userId, {
        question: "How much did I spend?",
        sessionId,
      });
      expect(mockTelegramApiClient.sendMessage).toHaveBeenCalledWith({
        token: bot.token,
        chatId,
        text: "You spent 50 euro",
      });
    });

    it("relays assistant error message to user", async () => {
      // Arrange
      const bot = fakeTelegramBot({ userId });

      // Connected bot matches incoming message
      mockTelegramBotRepository.findOneConnectedByUserId.mockResolvedValue(bot);
      // Telegram delivers reply
      mockTelegramApiClient.sendMessage.mockResolvedValue(Result.void);
      // Assistant returns business failure
      mockAssistantChatService.call.mockResolvedValue(
        Result.fail({
          message: "No data available",
          agentTrace: [],
          sessionId: generateId(),
        }),
      );

      // Act
      const result = await service.call({
        botId: bot.id,
        userId,
        chatId,
        text: "What is my balance?",
      });

      // Assert
      expect(result).toEqual(Result.succeed(undefined));
      expect(mockTelegramApiClient.sendMessage).toHaveBeenCalledWith({
        token: bot.token,
        chatId,
        text: "No data available",
      });
    });

    // Dependency failures

    it("returns failure when telegram sendMessage fails", async () => {
      // Arrange
      const bot = fakeTelegramBot({ userId });
      const sessionId = toId(`${bot.id}#${chatId}`);

      // Connected bot matches incoming message
      mockTelegramBotRepository.findOneConnectedByUserId.mockResolvedValue(bot);
      // Telegram rejects send
      mockTelegramApiClient.sendMessage.mockResolvedValue(
        Result.fail("Telegram API error"),
      );
      // Assistant answers question
      mockAssistantChatService.call.mockResolvedValue(
        Result.succeed({
          answer: "You spent 50 euro",
          agentTrace: [],
          sessionId,
        }),
      );

      // Act
      const result = await service.call({
        botId: bot.id,
        userId,
        chatId,
        text: "How much did I spend?",
      });

      // Assert
      expect(result).toEqual(Result.fail("Telegram API error"));
    });
  });
});
