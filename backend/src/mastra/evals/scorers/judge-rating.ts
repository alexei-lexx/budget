import { createScorer } from "@mastra/core/evals";
import { z } from "zod";
import type { EvalOutput } from "../eval-output";
import {
  JUDGE_PROMPT_TEMPLATE,
  JUDGE_RATING_LABELS,
  JUDGE_RATING_SCORES,
  judgeModel,
} from "../judge";

const groundTruthSchema = z.object({ criteria: z.string() });

export const judgeRatingScorer = createScorer<{ message: string }, EvalOutput>({
  id: "judge-rating",
  description: "Returns 0 to 1 for the rating of a judge model",
  judge: {
    model: judgeModel,
    // Mastra requires this field. The real task is in createPrompt below.
    instructions: "You rate the trajectory of an AI agent.",
  },
})
  .analyze({
    description: "Rates the agent trajectory against the criteria",
    outputSchema: z.object({
      // The explanation comes first, so the model reasons before it rates.
      explanation: z.string(),
      label: z.enum(JUDGE_RATING_LABELS),
    }),
    createPrompt: ({ run }) => {
      const { criteria } = groundTruthSchema.parse(run.groundTruth);

      // Functions prevent special replacement patterns, such as "$&".
      return JUDGE_PROMPT_TEMPLATE.replace(
        "{{criteria}}",
        () => criteria,
      ).replace("{{trajectory}}", () =>
        JSON.stringify(
          { userMessage: run.input?.message, ...run.output },
          null,
          2,
        ),
      );
    },
  })
  .generateScore(
    ({ results }) => JUDGE_RATING_SCORES[results.analyzeStepResult.label],
  )
  .generateReason(({ results }) => results.analyzeStepResult.explanation);
