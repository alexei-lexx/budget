import { DateString } from "../../types/date-string";
import { Id } from "../../types/id";

export const CREATE_TRANSACTION_TOOL_NAME = "create_transaction";

export interface AgentMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ToolExecution {
  tool: string;
  input: string;
  output: string;
}

interface AgentTraceText {
  type: "TEXT";
  content: string;
}

interface AgentTraceToolCall {
  type: "TOOL_CALL";
  toolName: string;
  input: string;
}

interface AgentTraceToolResult {
  type: "TOOL_RESULT";
  toolName: string;
  output: string;
}

interface AgentTraceToolError {
  type: "TOOL_ERROR";
  toolName: string;
  message: string;
}

export type AgentTraceMessage =
  | AgentTraceText
  | AgentTraceToolCall
  | AgentTraceToolResult
  | AgentTraceToolError;

export type AgentTraceMessageType = AgentTraceMessage["type"];

export interface Agent<TContext extends Record<string, unknown>> {
  invoke(
    state: { messages: readonly AgentMessage[] },
    config: { context: TContext },
  ): Promise<{
    answer?: string;
    agentTrace: AgentTraceMessage[];
    toolExecutions: ToolExecution[];
  }>;
}

/* eslint-disable-next-line "@typescript-eslint/consistent-type-definitions" */
export type AgentContext = {
  isVoiceInput: boolean;
  today: DateString;
  userId: Id;
};
