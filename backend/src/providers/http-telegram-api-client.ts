import { Result } from "effect";
import { z } from "zod";
import { Logger } from "../ports/providers/logger";
import { TelegramApiClient } from "../ports/providers/telegram-api-client";

const baseResponseSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true) }),
  z.object({ ok: z.literal(false), description: z.string() }),
]);

const webhookInfoResponseSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), result: z.object({ url: z.string() }) }),
  z.object({ ok: z.literal(false), description: z.string() }),
]);

export class HttpTelegramApiClient implements TelegramApiClient {
  private readonly baseUrl: string;
  private readonly logger: Logger;

  constructor({
    baseUrl = "https://api.telegram.org",
    logger,
  }: {
    baseUrl?: string;
    logger: Logger;
  }) {
    this.baseUrl = baseUrl;
    this.logger = logger;
  }

  async getWebhookInfo(
    token: string,
  ): Promise<Result.Result<{ url: string }, string>> {
    try {
      const response = await fetch(
        `${this.baseUrl}/bot${token}/getWebhookInfo`,
      );

      if (!response.ok) {
        this.logger.error(
          `Telegram getWebhookInfo failed: HTTP ${response.status}`,
        );
        return Result.fail(
          `Telegram getWebhookInfo failed: HTTP ${response.status}`,
        );
      }

      const parsed = webhookInfoResponseSchema.safeParse(await response.json());

      if (!parsed.success) {
        this.logger.error(
          "Telegram getWebhookInfo returned unexpected response format",
          parsed.error,
        );
        return Result.fail(
          "Telegram getWebhookInfo returned unexpected response format",
        );
      }

      if (!parsed.data.ok) {
        this.logger.error(
          `Telegram getWebhookInfo failed: ${parsed.data.description}`,
        );
        return Result.fail(
          `Telegram getWebhookInfo failed: ${parsed.data.description}`,
        );
      }

      return Result.succeed(parsed.data.result);
    } catch (error) {
      this.logger.error("Telegram getWebhookInfo failed:", error);
      return Result.fail(`Telegram getWebhookInfo failed: ${String(error)}`);
    }
  }

  async setWebhook(params: {
    token: string;
    url: string;
    secretToken: string;
  }): Promise<Result.Result<void, string>> {
    try {
      const response = await fetch(
        `${this.baseUrl}/bot${params.token}/setWebhook`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: params.url,
            secret_token: params.secretToken,
          }),
        },
      );

      if (!response.ok) {
        this.logger.error(
          `Telegram setWebhook failed: HTTP ${response.status}`,
        );
        return Result.fail(
          `Telegram setWebhook failed: HTTP ${response.status}`,
        );
      }

      const parsed = baseResponseSchema.safeParse(await response.json());

      if (!parsed.success) {
        this.logger.error(
          "Telegram setWebhook returned unexpected response format",
          parsed.error,
        );
        return Result.fail(
          "Telegram setWebhook returned unexpected response format",
        );
      }

      if (!parsed.data.ok) {
        this.logger.error(
          `Telegram setWebhook failed: ${parsed.data.description}`,
        );
        return Result.fail(
          `Telegram setWebhook failed: ${parsed.data.description}`,
        );
      }

      return Result.void;
    } catch (error) {
      this.logger.error("Telegram setWebhook failed:", error);
      return Result.fail(`Telegram setWebhook failed: ${String(error)}`);
    }
  }

  async deleteWebhook(token: string): Promise<Result.Result<void, string>> {
    try {
      const response = await fetch(
        `${this.baseUrl}/bot${token}/deleteWebhook`,
        { method: "POST" },
      );

      if (!response.ok) {
        this.logger.error(
          `Telegram deleteWebhook failed: HTTP ${response.status}`,
        );
        return Result.fail(
          `Telegram deleteWebhook failed: HTTP ${response.status}`,
        );
      }

      const parsed = baseResponseSchema.safeParse(await response.json());

      if (!parsed.success) {
        this.logger.error(
          "Telegram deleteWebhook returned unexpected response format",
          parsed.error,
        );
        return Result.fail(
          "Telegram deleteWebhook returned unexpected response format",
        );
      }

      if (!parsed.data.ok) {
        this.logger.error(
          `Telegram deleteWebhook failed: ${parsed.data.description}`,
        );
        return Result.fail(
          `Telegram deleteWebhook failed: ${parsed.data.description}`,
        );
      }

      return Result.void;
    } catch (error) {
      this.logger.error("Telegram deleteWebhook failed:", error);
      return Result.fail(`Telegram deleteWebhook failed: ${String(error)}`);
    }
  }

  async sendMessage(params: {
    token: string;
    chatId: number;
    text: string;
  }): Promise<Result.Result<void, string>> {
    try {
      const response = await fetch(
        `${this.baseUrl}/bot${params.token}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: params.chatId,
            text: params.text,
          }),
        },
      );

      if (!response.ok) {
        this.logger.error(
          `Telegram sendMessage failed: HTTP ${response.status}`,
        );
        return Result.fail(
          `Telegram sendMessage failed: HTTP ${response.status}`,
        );
      }

      const parsed = baseResponseSchema.safeParse(await response.json());

      if (!parsed.success) {
        this.logger.error(
          "Telegram sendMessage returned unexpected response format",
          parsed.error,
        );
        return Result.fail(
          "Telegram sendMessage returned unexpected response format",
        );
      }

      if (!parsed.data.ok) {
        this.logger.error(
          `Telegram sendMessage failed: ${parsed.data.description}`,
        );
        return Result.fail(
          `Telegram sendMessage failed: ${parsed.data.description}`,
        );
      }

      return Result.void;
    } catch (error) {
      this.logger.error("Telegram sendMessage failed:", error);
      return Result.fail(`Telegram sendMessage failed: ${String(error)}`);
    }
  }
}
