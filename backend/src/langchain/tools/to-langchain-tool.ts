import { RequestContext } from "@mastra/core/request-context";
import {
  Tool,
  ToolExecutionContext,
  isValidationError,
} from "@mastra/core/tools";
import { tool } from "langchain";
import { z } from "zod";

// Converts a Mastra tool to a LangChain tool.
export function toLangChainTool<TInput, TOutput, TRequestContext>({
  id,
  description,
  inputSchema,
  execute,
}: Tool<
  TInput,
  TOutput,
  unknown,
  unknown,
  ToolExecutionContext<unknown, unknown, TRequestContext>,
  string,
  TRequestContext
>) {
  // Mastra types this field as optional.
  if (!execute) {
    throw new Error(`Mastra tool '${id}' has no execute function`);
  }

  // Mastra accepts input schemas that LangChain does not support.
  if (!(inputSchema instanceof z.ZodObject)) {
    throw new Error(`Input schema of Mastra tool '${id}' is not a Zod object`);
  }

  return tool(
    async (input: TInput, config) => {
      const requestContext = new RequestContext<TRequestContext>();

      for (const [key, value] of Object.entries(config?.context ?? {})) {
        requestContext.setRaw(key, value);
      }

      const output = await execute(input, { requestContext });

      // Mastra returns validation errors as normal output.
      // LangChain finds only input errors before the call,
      // so context and output errors can occur here.
      // Without this check, the model gets them as a success.
      if (isValidationError(output)) {
        throw new Error(output.message);
      }

      return output;
    },
    { name: id, description, schema: inputSchema },
  );
}
