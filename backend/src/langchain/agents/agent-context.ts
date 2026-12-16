import { z } from "zod";
import { AgentContext } from "../../ports/agent-types";
import { toDateString } from "../../types/date-string";
import { toId } from "../../types/id";

export const agentContextSchema = z.object({
  isVoiceInput: z.boolean().default(false),
  today: z.iso.date().transform(toDateString),
  userId: z.uuid().transform(toId),
}) satisfies z.ZodType<AgentContext>;
