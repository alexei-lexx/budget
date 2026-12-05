import { ToolAnnotations } from "@modelcontextprotocol/server";
import { Result } from "effect";
import { z } from "zod";

export interface Tool<TInput = unknown> {
  name: string;
  description: string;
  inputSchema: z.ZodType<TInput>;
  annotations?: ToolAnnotations;
  run(input: TInput): Promise<Result.Result<unknown, string>>;
}
