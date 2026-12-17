import { Result } from "effect";
import { Logger } from "../ports/providers/logger";
import { TelegramApiClient } from "../ports/providers/telegram-api-client";
import { TelegramBotRepository } from "../ports/repositories/telegram-bot-repository";
import { Id, toId } from "../types/id";
import { AssistantChatService } from "./assistant-chat-service";

export interface ProcessTelegramMessageInput {
  botId: Id;
  chatId: number;
  text: string | null;
  userId: Id;
}

export interface ProcessTelegramMessageService {
  call(
    input: ProcessTelegramMessageInput,
  ): Promise<Result.Result<void, string>>;
}

export class ProcessTelegramMessageServiceImpl implements ProcessTelegramMessageService {
  private readonly assistantChatService: AssistantChatService;
  private readonly logger: Logger;
  private readonly telegramApiClient: TelegramApiClient;
  private readonly telegramBotRepository: TelegramBotRepository;

  constructor(deps: {
    assistantChatService: AssistantChatService;
    logger: Logger;
    telegramApiClient: TelegramApiClient;
    telegramBotRepository: TelegramBotRepository;
  }) {
    this.assistantChatService = deps.assistantChatService;
    this.logger = deps.logger;
    this.telegramApiClient = deps.telegramApiClient;
    this.telegramBotRepository = deps.telegramBotRepository;
  }

  async call(
    input: ProcessTelegramMessageInput,
  ): Promise<Result.Result<void, string>> {
    const { botId, userId, chatId, text } = input;

    const bot =
      await this.telegramBotRepository.findOneConnectedByUserId(userId);

    if (!bot) {
      // No connected bot for this user — nothing to do
      this.logger.warn(`No connected bot found for user ${userId}`);
      return Result.void;
    }

    if (bot.id !== botId) {
      // User reconnected a different bot — nothing to do
      this.logger.warn(
        `Received message for bot ${botId}, but currently connected bot for user ${userId} is ${bot.id}`,
      );
      return Result.void;
    }

    if (!text) {
      const result = await this.telegramApiClient.sendMessage({
        token: bot.token,
        chatId,
        text: "I can only process text messages",
      });

      if (Result.isFailure(result)) {
        this.logger.error("Failed to send reply:", result.failure);
        return result;
      }

      return Result.void;
    }

    // Derive a deterministic sessionId from the bot+chat context
    const sessionId = toId(`${botId}#${chatId}`);

    const assistantResult = await this.assistantChatService.call(userId, {
      question: text,
      sessionId,
    });

    const replyText = Result.isSuccess(assistantResult)
      ? assistantResult.success.answer
      : assistantResult.failure.message || "Unknown error occurred";

    const result = await this.telegramApiClient.sendMessage({
      token: bot.token,
      chatId,
      text: replyText,
    });

    if (Result.isFailure(result)) {
      this.logger.error("Failed to send reply:", result.failure);
      return result;
    }

    return Result.void;
  }
}
