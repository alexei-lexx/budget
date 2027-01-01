import { isDeepStrictEqual } from "node:util";
import { createScorer } from "@mastra/core/evals";
import { z } from "zod";
import type { EvalOutput } from "../eval-output";
import { restoreUndefined } from "../undefined-marker";

const groundTruthSchema = z.preprocess(
  restoreUndefined,
  z.object({
    toolCalls: z.array(
      z.object({
        name: z.string(),
        args: z.record(z.string(), z.unknown()),
      }),
    ),
  }),
);

export const toolCallsMatchScorer = createScorer<unknown, EvalOutput>({
  id: "tool-calls-match",
  description: "Returns 1 when the agent makes each expected tool call",
}).generateScore(({ run }) => {
  const expected = groundTruthSchema.parse(run.groundTruth);

  const unmatchedCalls = [...run.output.toolCalls];

  // The agent can make other calls and send other arguments.
  const isMatch = expected.toolCalls.every((expectedCall) => {
    const matchIndex = unmatchedCalls.findIndex(
      (toolCall) =>
        toolCall.name === expectedCall.name &&
        Object.entries(expectedCall.args).every(([name, value]) =>
          isDeepStrictEqual(toolCall.args[name], value),
        ),
    );

    if (matchIndex === -1) {
      return false;
    }

    // Each call matches only one expected call.
    unmatchedCalls.splice(matchIndex, 1);
    return true;
  });

  return isMatch ? 1 : 0;
});
