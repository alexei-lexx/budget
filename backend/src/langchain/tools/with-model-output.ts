import { Result } from "effect";
import { DynamicStructuredTool } from "langchain";

// Tool output that the model receives as JSON
// Keeps the JSON shape independent of the Result library
// The key order gives the same JSON text as before
type ModelOutput<TData, TError> =
  { data: TData; success: true } | { error: TError; success: false };

function toModelOutput<TData, TError>(
  result: Result.Result<TData, TError>,
): ModelOutput<TData, TError> {
  if (Result.isFailure(result)) {
    return { error: result.failure, success: false };
  }

  return { data: result.success, success: true };
}

// Makes a copy of the tool that converts a returned Result to the model output
// The conversion happens before LangChain serializes the output,
// so the model, the callbacks, and the agent trace get the same text
export function withModelOutput(original: DynamicStructuredTool) {
  return new DynamicStructuredTool({
    name: original.name,
    description: original.description,
    schema: original.schema,
    func: async (input, runManager, config) => {
      const output = await original.func(input, runManager, config);

      return Result.isResult(output) ? toModelOutput(output) : output;
    },
  });
}
