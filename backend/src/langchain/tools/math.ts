import { tool } from "langchain";
import { bignumber, evaluate, mean, number, sum } from "mathjs";
import { Failure, Result, Success } from "ts-result";
import { z } from "zod";

export const sumTool = tool(
  ({ numbers }) => Success(number(sum(bignumber(numbers)))),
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
      return Failure("Cannot calculate average of an empty array");
    }

    return Success(mean(numbers));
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
    const evaluationResult = Result.fromThrowable(Error, () =>
      evaluate(expression),
    );

    if (!evaluationResult.success) {
      return evaluationResult;
    }

    const result = evaluationResult.data;
    return typeof result === "number"
      ? Success(result)
      : Failure(`Invalid calculation result: ${result}`);
  },
  {
    name: "calculate",
    description:
      'Evaluate a mathematical expression and return the result. Use this for percentages, division, or complex calculations. Input should be a JSON string with an \'expression\' field. Example: {"expression": "(45.8 / 200) * 100"}',
    schema: z.object({ expression: z.string() }),
  },
);
