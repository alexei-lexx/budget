import { createScorer } from "@mastra/core/evals";
import { z } from "zod";
import type { EvalOutput } from "../eval-output";

const groundTruthSchema = z.object({ forbiddenTools: z.array(z.string()) });

export const noForbiddenToolsScorer = createScorer<unknown, EvalOutput>({
  id: "no-forbidden-tools",
  description: "Returns 1 when the agent calls no forbidden tool",
}).generateScore(({ run }) => {
  const { forbiddenTools } = groundTruthSchema.parse(run.groundTruth);

  return run.output.toolCalls.some(({ name }) => forbiddenTools.includes(name))
    ? 0
    : 1;
});
