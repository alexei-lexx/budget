import { Result } from "effect";
import { DynamicStructuredTool } from "langchain";
import { toToolOutput } from "../../agent-dtos/tool-output";

// Makes a copy of the tool that converts a returned Result to the model output
// The conversion happens before LangChain serializes the output,
// so the model, the callbacks, and the agent trace get the same text
export function withModelOutput(original: DynamicStructuredTool) {
  return new DynamicStructuredTool({
    ...original,
    func: async (input, runManager, config) => {
      const output = await original.func(input, runManager, config);

      return Result.isResult(output) ? toToolOutput(output) : output;
    },
  });
}
