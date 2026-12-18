import { Result } from "effect";
import { z } from "zod";
import { Logger } from "../ports/providers/logger";
import { TelegramBotService } from "../ports/services/telegram-bot-service";

export interface TelegramWebhookRequest {
  secretToken: string | undefined;
  body: string | undefined;
}

export interface TelegramWebhookResponse {
  statusCode: number;
  headers?: Record<string, string>;
  body: string;
}

const telegramUpdateSchema = z.object({
  update_id: z.number(),
  message: z
    .object({
      message_id: z.number(),
      chat: z.object({ id: z.number() }),
      text: z.string().optional(),
    })
    .optional(),
});

type TelegramUpdate = z.infer<typeof telegramUpdateSchema>;

export function createTelegramWebhook({
  logger,
  telegramBotService,
}: {
  logger: Logger;
  telegramBotService: TelegramBotService;
}): (request: TelegramWebhookRequest) => Promise<TelegramWebhookResponse> {
  return async ({ secretToken, body }) => {
    if (!secretToken) {
      return { statusCode: 403, body: "Forbidden" };
    }

    if (!body) {
      return { statusCode: 400, body: "Bad Request" };
    }

    let telegramUpdate: TelegramUpdate;

    try {
      telegramUpdate = telegramUpdateSchema.parse(JSON.parse(body));
    } catch (error) {
      logger.error("Failed to parse request body:", error);

      return { statusCode: 400, body: "Bad Request" };
    }

    if (telegramUpdate.message) {
      const result = await telegramBotService.acceptMessage(secretToken, {
        chatId: telegramUpdate.message.chat.id,
        text: telegramUpdate.message.text,
      });

      if (Result.isFailure(result)) {
        logger.error("Failed to accept Telegram message:", result.failure);
        throw new Error(`Failed to accept Telegram message: ${result.failure}`);
      }

      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: "sendChatAction",
          chat_id: telegramUpdate.message.chat.id,
          action: "typing",
        }),
      };
    }

    return { statusCode: 200, body: "OK" };
  };
}
