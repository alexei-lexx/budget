import { Result } from "effect";
import { tool } from "langchain";
import { bignumber, evaluate, mean, number, sum } from "mathjs";
import { z } from "zod";

export const sumTool = tool(
  ({ numbers }) => Result.succeed(number(sum(bignumber(numbers)))),
  {
    name: "sum",
    description:
      "Calculate the sum of an array of numbers. Use this to add up transaction amounts. Input should be a JSON string with a 'numbers' array. Example: {\"numbers\": [10.5, 20.3, 15.0]}",
    schema: z.object({ numbers: z.array(z.number()) }),
  },
);

export const avgTool = tool(
  ({ numbers }) => {
    if (numbers.length === 0) {
      return Result.fail("Cannot calculate average of an empty array");
    }

    return Result.succeed(mean(numbers));
  },
  {
    name: "avg",
    description:
      "Calculate the average of an array of numbers. Input should be a JSON string with a 'numbers' array. Example: {\"numbers\": [10.5, 20.3, 15.0]}",
    schema: z.object({ numbers: z.array(z.number()) }),
  },
);

export const calculateTool = tool(
  ({ expression }) => {
    const evaluationResult = Result.try({
      try: () => evaluate(expression),
      catch: (error) => {
        if (error instanceof Error) return error.message;
        throw error;
      },
    });

    if (Result.isFailure(evaluationResult)) {
      return evaluationResult;
    }

    const result = evaluationResult.success;
    return typeof result === "number"
      ? Result.succeed(result)
      : Result.fail(`Invalid calculation result: ${result}`);
  },
  {
    name: "calculate",
    description:
      'Evaluate a mathematical expression and return the result. Use this for percentages, division, or complex calculations. Input should be a JSON string with an \'expression\' field. Example: {"expression": "(45.8 / 200) * 100"}',
    schema: z.object({ expression: z.string() }),
  },
);
