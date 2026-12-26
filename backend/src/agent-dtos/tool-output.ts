import { Result } from "effect";
import { z } from "zod";

// Output of an agent tool that the model receives as JSON.
export type ToolOutput<TData, TError> =
  { data: TData; success: true } | { error: TError; success: false };

export function toToolOutput<TData, TError>(
  result: Result.Result<TData, TError>,
): ToolOutput<TData, TError> {
  return Result.isSuccess(result)
    ? { data: result.success, success: true }
    : { error: result.failure, success: false };
}

// Describes both outcomes, because Mastra replaces an output
// that does not match the schema with a validation error.
export function toolOutputSchema<TData>(dataSchema: z.ZodType<TData>) {
  return z.toZod<ToolOutput<TData, string>>()(
    z.discriminatedUnion("success", [
      z.object({ data: dataSchema, success: z.literal(true) }),
      z.object({ error: z.string(), success: z.literal(false) }),
    ]),
  );
}
