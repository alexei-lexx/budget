import { AIMessage, BaseMessage, ToolMessage } from "langchain";
import { AgentTraceMessage } from "../ports/agent-types";

export function extractLastMessageText(
  messages: BaseMessage[],
): string | undefined {
  const lastMessage = messages.at(-1);
  let result: string | undefined = undefined;

  if (lastMessage) {
    if (typeof lastMessage.content === "string") {
      result = lastMessage.content;
    } else if (Array.isArray(lastMessage.content)) {
      const lastTextBlock = lastMessage.content.findLast(
        (item) => typeof item === "object" && item !== null && "text" in item,
      )?.text;

      result = lastTextBlock ? String(lastTextBlock) : undefined;
    }
  }

  return result;
}

export function extractAgentTraceTexts(
  message: AIMessage,
): AgentTraceMessage[] {
  const result: AgentTraceMessage[] = [];

  if (typeof message.content === "string") {
    if (message.content.trim()) {
      result.push({
        type: "TEXT",
        content: message.content,
      });
    }
  } else if (Array.isArray(message.content)) {
    for (const block of message.content) {
      if (typeof block !== "object" || block === null) continue;

      let text: unknown;

      if ("text" in block) {
        text = block.text;
      } else if ("reasoning" in block) {
        text = block["reasoning"];
      }

      if (text) {
        result.push({
          type: "TEXT",
          content: String(text),
        });
      }
    }
  }

  for (const toolCall of message.tool_calls || []) {
    result.push({
      type: "TOOL_CALL",
      toolName: toolCall.name,
      input: prettifyJson(toolCall.args),
    });
  }

  return result;
}

export function extractAgentTraceToolResult(
  message: ToolMessage,
): AgentTraceMessage {
  const toolName = message.name || "Unknown tool";
  const rawToolOutput = message.content;
  let toolOutput: string;

  if (typeof rawToolOutput === "string") {
    let parsedToolOutput: unknown;

    try {
      parsedToolOutput = JSON.parse(String(rawToolOutput));
      toolOutput = prettifyJson(parsedToolOutput);
    } catch {
      toolOutput = rawToolOutput;
    }

    // A tool that returns a Failure ends normally,
    // so its serialized Result is the only sign of the failure
    if (
      typeof parsedToolOutput === "object" &&
      parsedToolOutput !== null &&
      "success" in parsedToolOutput &&
      parsedToolOutput.success === false &&
      "error" in parsedToolOutput &&
      typeof parsedToolOutput.error === "string"
    ) {
      return {
        type: "TOOL_ERROR",
        toolName,
        message: parsedToolOutput.error,
      };
    }
  } else {
    toolOutput = String(rawToolOutput);
  }

  return {
    type: "TOOL_RESULT",
    toolName,
    output: toolOutput,
  };
}

function prettifyJson(value: unknown) {
  return JSON.stringify(value, null, 2);
}
