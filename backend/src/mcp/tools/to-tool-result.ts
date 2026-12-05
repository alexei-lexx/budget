import { CallToolResult } from "@modelcontextprotocol/server";
import { Result } from "effect";

export function toToolResult<TData>(
  result: Result.Result<TData, string>,
): CallToolResult {
  if (Result.isFailure(result)) {
    return {
      content: [{ type: "text", text: result.failure }],
      isError: true,
    };
  }

  return {
    content: [{ type: "text", text: JSON.stringify(result.success) }],
  };
}
