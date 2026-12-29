import { z } from "zod";
import { AgentContext } from "../../ports/agents/agent";
import { toDateString } from "../../types/date-string";
import { requestContextSchema } from "../tools/request-context";

export const agentRequestContextSchema = z.toZod<AgentContext>()(
  requestContextSchema.extend({
    isVoiceInput: z.boolean(),
    today: z.iso.date().transform(toDateString),
  }),
);
