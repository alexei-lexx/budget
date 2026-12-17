import { Result } from "effect";
import { ModelError } from "../models/model-error";
import { TelegramBot } from "../models/telegram-bot";
import { BackgroundJobDispatcher } from "../ports/providers/background-job-dispatcher";
import { Logger } from "../ports/providers/logger";
import { TelegramApiClient } from "../ports/providers/telegram-api-client";
import { TelegramBotRepository } from "../ports/repositories/telegram-bot-repository";
import { Id } from "../types/id";

export interface MaskedTelegramBot {
  id: Id;
  maskedToken: string;
}

function maskToken(token: string): string {
  return `••••${token.slice(-4)}`;
}

function maskTelegramBot(bot: TelegramBot): MaskedTelegramBot {
  return {
    id: bot.id,
    maskedToken: maskToken(bot.token),
  };
}

export interface TelegramBotService {
  findOneConnected(
    userId: Id,
  ): Promise<Result.Result<MaskedTelegramBot | null, string>>;
  test(userId: Id): Promise<Result.Result<boolean, string>>;
  connect(
    userId: Id,
    token: string,
  ): Promise<Result.Result<MaskedTelegramBot, string>>;
  disconnect(userId: Id): Promise<Result.Result<boolean, string>>;
  acceptMessage(
    webhookSecret: string,
    message: { chatId: number; text?: string },
  ): Promise<Result.Result<void, string>>;
}

export class TelegramBotServiceImpl implements TelegramBotService {
  private readonly apiBaseUrl: string;
  private readonly backgroundJobDispatcher: BackgroundJobDispatcher;
  private readonly logger: Logger;
  private readonly telegramApiClient: TelegramApiClient;
  private readonly telegramBotRepository: TelegramBotRepository;

  constructor(deps: {
    apiBaseUrl: string;
    backgroundJobDispatcher: BackgroundJobDispatcher;
    logger: Logger;
    telegramApiClient: TelegramApiClient;
    telegramBotRepository: TelegramBotRepository;
  }) {
    this.apiBaseUrl = deps.apiBaseUrl;
    this.backgroundJobDispatcher = deps.backgroundJobDispatcher;
    this.logger = deps.logger;
    this.telegramApiClient = deps.telegramApiClient;
    this.telegramBotRepository = deps.telegramBotRepository;
  }

  async findOneConnected(
    userId: Id,
  ): Promise<Result.Result<MaskedTelegramBot | null, string>> {
    const bot =
      await this.telegramBotRepository.findOneConnectedByUserId(userId);

    if (!bot) {
      return Result.succeed(null);
    }

    return Result.succeed(maskTelegramBot(bot));
  }

  async test(userId: Id): Promise<Result.Result<boolean, string>> {
    const bot =
      await this.telegramBotRepository.findOneConnectedByUserId(userId);

    if (!bot) {
      return Result.fail("No connected bot found");
    }

    const infoResult = await this.telegramApiClient.getWebhookInfo(bot.token);

    if (Result.isFailure(infoResult)) {
      return Result.fail(
        "Failed to reach Telegram. Check the bot is still active.",
      );
    }

    if (infoResult.success.url !== this.webhookUrl) {
      return Result.fail("Bot webhook is not registered");
    }

    return Result.succeed(true);
  }

  async connect(
    userId: Id,
    token: string,
  ): Promise<Result.Result<MaskedTelegramBot, string>> {
    const trimmedToken = token.trim();

    if (!trimmedToken) {
      return Result.fail("Bot token is required");
    }

    const existingConnectedBot =
      await this.telegramBotRepository.findOneConnectedByUserId(userId);

    if (existingConnectedBot) {
      return Result.fail("A bot is already connected. Disconnect it first.");
    }

    // Create a PENDING record first
    const botResult = Result.try({
      try: () => TelegramBot.create({ userId, token: trimmedToken }),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(botResult)) return Result.fail(botResult.failure);

    const bot = botResult.success;
    await this.telegramBotRepository.create(bot);

    const setWebhookResult = await this.telegramApiClient.setWebhook({
      secretToken: bot.webhookSecret,
      token: bot.token,
      url: this.webhookUrl,
    });

    if (Result.isFailure(setWebhookResult)) {
      // setWebhook failed — archive the pending record to avoid stuck records
      const archivedBotResult = Result.try({
        try: () => bot.archive(),
        catch: (error) => {
          if (error instanceof ModelError) return error.message;
          throw error;
        },
      });
      if (Result.isFailure(archivedBotResult))
        return Result.fail(archivedBotResult.failure);

      const archivedBot = archivedBotResult.success;

      await this.telegramBotRepository.update(archivedBot);

      return Result.fail(
        "Failed to connect Telegram bot. Check the token and try again.",
      );
    }

    const botToConnectResult = Result.try({
      try: () => bot.connect(),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(botToConnectResult))
      return Result.fail(botToConnectResult.failure);

    const botToConnect = botToConnectResult.success;

    const connected = await this.telegramBotRepository.update(botToConnect);

    return Result.succeed(maskTelegramBot(connected));
  }

  async disconnect(userId: Id): Promise<Result.Result<boolean, string>> {
    const bot =
      await this.telegramBotRepository.findOneConnectedByUserId(userId);

    if (!bot) {
      return Result.fail("No connected bot found");
    }

    const botToDisconnectResult = Result.try({
      try: () => bot.disconnect(),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(botToDisconnectResult))
      return Result.fail(botToDisconnectResult.failure);

    const botToDisconnect = botToDisconnectResult.success;

    const deletingBot =
      await this.telegramBotRepository.update(botToDisconnect);

    // Best-effort: delete the webhook from Telegram before archiving
    // Failure is non-fatal
    await this.telegramApiClient.deleteWebhook(bot.token);

    const botToArchiveResult = Result.try({
      try: () => deletingBot.archive(),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(botToArchiveResult))
      return Result.fail(botToArchiveResult.failure);

    const botToArchive = botToArchiveResult.success;

    await this.telegramBotRepository.update(botToArchive);

    return Result.succeed(true);
  }

  async acceptMessage(
    webhookSecret: string,
    message: { chatId: number; text?: string },
  ): Promise<Result.Result<void, string>> {
    if (!webhookSecret) {
      return Result.fail("Webhook secret is required");
    }

    const bot =
      await this.telegramBotRepository.findOneConnectedByWebhookSecret(
        webhookSecret,
      );

    if (!bot) {
      // Unknown or inactive bot — silently ignore
      this.logger.warn("Unknown or inactive bot");
      return Result.void;
    }

    await this.backgroundJobDispatcher.dispatch({
      type: "telegram-message",
      payload: {
        botId: bot.id,
        chatId: message.chatId,
        text: message.text ?? null,
        userId: bot.userId,
      },
    });

    return Result.void;
  }

  private get webhookUrl(): string {
    return `${this.apiBaseUrl}/webhooks/telegram`;
  }
}
