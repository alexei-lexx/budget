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

/**
 * Service layer record of one step of an agent run
 */
export type AgentTraceMessage =
  | AgentTraceText
  | AgentTraceToolCall
  | AgentTraceToolResult
  | AgentTraceToolError;

export type AgentTraceMessageType = AgentTraceMessage["type"];
