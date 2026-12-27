import { createTool } from "@mastra/core/tools";
import { bignumber, number, sum } from "mathjs";
import { z } from "zod";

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
