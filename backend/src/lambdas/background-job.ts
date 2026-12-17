import { Result } from "effect";
import { z } from "zod";
import {
  resolveLogger,
  resolveProcessTelegramMessageService,
} from "../dependencies";
import { BackgroundJob } from "../ports/providers/background-job-dispatcher";
import { toId } from "../types/id";
import { createSingleton } from "../utils/dependency-injection";
import { injectRuntimeEnv } from "./bootstrap";

// Handler runs per invocation; cache so warm-start invocations skip the SSM fetch.
const ensureRuntimeEnv = createSingleton(() => injectRuntimeEnv(process.env));

const backgroundJobEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("telegram-message"),
    payload: z.object({
      botId: z.string().min(1).transform(toId),
      chatId: z.number(),
      text: z.string().nullable(),
      userId: z.string().min(1).transform(toId),
    }),
  }),
]) satisfies z.ZodType<BackgroundJob>;

export const handler = async (rawEvent: unknown): Promise<void> => {
  await ensureRuntimeEnv();

  const logger = resolveLogger();

  const parsedEvent = backgroundJobEventSchema.safeParse(rawEvent);

  if (!parsedEvent.success) {
    logger.error("Invalid background job event:", parsedEvent.error.issues);
    throw parsedEvent.error;
  }

  const event = parsedEvent.data;

  logger.info(`Processing job type: ${event.type}`);

  switch (event.type) {
    case "telegram-message": {
      const service = await resolveProcessTelegramMessageService();
      const result = await service.call({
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
