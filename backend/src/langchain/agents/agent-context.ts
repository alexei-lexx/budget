import { z } from "zod";
import { AgentContext } from "../../ports/agents/agent";
import { toolContextSchema } from "../tools/tool-context";

export const agentContextSchema = z.toZod<AgentContext>()(
  toolContextSchema.extend({
    isVoiceInput: z.boolean().default(false),
  }),
);
