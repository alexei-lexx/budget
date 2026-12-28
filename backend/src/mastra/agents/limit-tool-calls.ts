import { Tool, ToolExecutionContext } from "@mastra/core/tools";

// Makes a copy of the tool that runs at most `limit` times.
// Each copy has its own counter, so make a new copy for each agent run.
export function limitToolCalls<TInput, TOutput, TRequestContext>(
  tool: Tool<
    TInput,
    TOutput,
    unknown,
    unknown,
    ToolExecutionContext<unknown, unknown, TRequestContext>,
    string,
    TRequestContext
  >,
  limit: number,
) {
  const { id, execute } = tool;

  // Mastra types this field as optional.
  if (!execute) {
    throw new Error(`Mastra tool '${id}' has no execute function`);
  }

  let callCount = 0;

  return {
    ...tool,
    execute: async (input: TInput, context?: Parameters<typeof execute>[1]) => {
      if (callCount >= limit) {
        return {
          error: `Tool call limit exceeded. Do not call '${id}' again.`,
          success: false as const,
        };
      }

      // Count the call before it starts, so that parallel calls see it.
      callCount += 1;
      const output = await execute(input, context);

      // A returned failure means that the tool changed nothing,
      // so the model can try again.
      // A thrown error or an invalid output does not prove this.
      if (isFailure(output)) {
        callCount -= 1;
      }

      return output;
    },
  };
}

function isFailure(output: unknown): boolean {
  return (
    typeof output === "object" &&
    output !== null &&
    "success" in output &&
    output.success === false
  );
}
