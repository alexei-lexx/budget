import { z } from "zod";
import { CHAT_MESSAGE_ROLES, ChatMessageData } from "../../models/chat-message";
import { toDateTimeString } from "../../types/date-time-string";
import { toId } from "../../types/id";

export const chatMessageSchema = z.object({
  id: z.uuid().transform(toId),
  userId: z.uuid().transform(toId),
  sessionId: z.string().min(1).transform(toId),
  role: z.enum(CHAT_MESSAGE_ROLES),
  content: z.string(),
  createdAt: z.iso.datetime().transform(toDateTimeString),
  expiresAt: z.int().positive(),
}) satisfies z.ZodType<ChatMessageData>;

export const chatMessageDbItemSchema = chatMessageSchema.extend({
  sessionSortKey: z.string().min(1),
});
