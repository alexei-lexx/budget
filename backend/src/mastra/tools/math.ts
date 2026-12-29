import { createTool } from "@mastra/core/tools";
import { Result } from "effect";
import { bignumber, evaluate, mean, number, sum } from "mathjs";
import { z } from "zod";
import { toToolOutput, toolOutputSchema } from "../../agent-dtos/tool-output";

export const sumTool = createTool({
  id: "sum",
  description:
    "Calculate the sum of an array of numbers. Use this to add up transaction amounts. Input should be a JSON string with a 'numbers' array. Example: {\"numbers\": [10.5, 20.3, 15.0]}",
  inputSchema: z.object({ numbers: z.array(z.number()) }),
  outputSchema: z.object({ data: z.number(), success: z.literal(true) }),
  execute: async ({ numbers }) => ({
    data: number(sum(bignumber(numbers))),
    success: true as const,
  }),
});

export const avgTool = createTool({
  id: "avg",
  description:
    "Calculate the average of an array of numbers. Input should be a JSON string with a 'numbers' array. Example: {\"numbers\": [10.5, 20.3, 15.0]}",
  inputSchema: z.object({ numbers: z.array(z.number()) }),
  outputSchema: toolOutputSchema(z.number()),
  execute: async ({ numbers }) => {
    if (numbers.length === 0) {
      return toToolOutput(
        Result.fail("Cannot calculate average of an empty array"),
      );
    }

    return toToolOutput(Result.succeed(number(mean(bignumber(numbers)))));
  },
});

export const calculateTool = createTool({
  id: "calculate",
  description:
    'Evaluate a mathematical expression and return the result. Use this for percentages, division, or complex calculations. Input should be a JSON string with an \'expression\' field. Example: {"expression": "(45.8 / 200) * 100"}',
  inputSchema: z.object({ expression: z.string() }),
  outputSchema: toolOutputSchema(z.number()),
  execute: async ({ expression }) => {
    const evaluationResult = Result.try({
      try: () => evaluate(expression),
      catch: (error) => {
        if (error instanceof Error) return error.message;
        throw error;
      },
    });

    if (Result.isFailure(evaluationResult)) {
      return toToolOutput(evaluationResult);
    }

    const result = evaluationResult.success;
    // JSON writes Infinity and NaN as null,
    // so the model cannot see what went wrong.
    return toToolOutput(
      Number.isFinite(result)
        ? Result.succeed(result)
        : Result.fail(`Invalid calculation result: ${result}`),
    );
  },
});
