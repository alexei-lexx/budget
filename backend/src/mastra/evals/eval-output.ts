import { z } from "zod";

export const evalOutputSchema = z.object({
  agentReply: z.string(),
  toolCalls: z.array(
    z.object({
      name: z.string(),
      args: z.record(z.string(), z.unknown()),
      result: z.unknown().optional(),
    }),
  ),
});

export type EvalOutput = z.infer<typeof evalOutputSchema>;
