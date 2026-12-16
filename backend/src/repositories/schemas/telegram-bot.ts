import { z } from "zod";
import {
  TELEGRAM_BOT_STATUSES,
  TelegramBotData,
} from "../../models/telegram-bot";
import { toDateTimeString } from "../../types/date-time-string";
import { toId } from "../../types/id";

export const telegramBotSchema = z.object({
  id: z.uuid().transform(toId),
  userId: z.string().min(1).transform(toId),
  token: z.string().min(1),
  webhookSecret: z.uuid(),
  status: z.enum(TELEGRAM_BOT_STATUSES),
  isArchived: z.boolean(),
  createdAt: z.iso.datetime().transform(toDateTimeString),
  updatedAt: z.iso.datetime().transform(toDateTimeString),
}) satisfies z.ZodType<TelegramBotData>;
