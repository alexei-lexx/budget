import { Result } from "effect";
import { z } from "zod";
import { BackgroundJob } from "../ports/jobs";
import { Logger } from "../ports/providers/logger";
import { ProcessTelegramMessageService } from "../ports/services/process-telegram-message-service";
import { toId } from "../types/id";

const backgroundJobEventSchema = z.toZod<BackgroundJob>()(
  z.discriminatedUnion("type", [
    z.object({
      type: z.literal("telegram-message"),
      payload: z.object({
        botId: z.string().min(1).transform(toId),
        chatId: z.number(),
        text: z.string().nullable(),
        userId: z.string().min(1).transform(toId),
      }),
    }),
  ]),
);

export function createJobRouter({
  logger,
  processTelegramMessageService,
}: {
  logger: Logger;
  processTelegramMessageService: ProcessTelegramMessageService;
}): (rawEvent: unknown) => Promise<void> {
  return async (rawEvent) => {
    const parsedEvent = backgroundJobEventSchema.safeParse(rawEvent);

    if (!parsedEvent.success) {
      logger.error("Invalid background job event:", parsedEvent.error.issues);
      throw parsedEvent.error;
    }

    const event = parsedEvent.data;

    logger.info(`Processing job type: ${event.type}`);

    switch (event.type) {
      case "telegram-message": {
        const result = await processTelegramMessageService.call({
          botId: event.payload.botId,
          chatId: event.payload.chatId,
          text: event.payload.text,
          userId: event.payload.userId,
        });

        if (Result.isFailure(result)) {
          logger.error("Failed to process telegram message:", result.failure);
          throw new Error(result.failure);
        }

        break;
      }
    }
  };
}
