import { AIMessage, BaseMessage, ToolMessage } from "langchain";
import { describe, expect, it } from "vitest";
import { extractAgentTraceToolResult, extractLastMessageText } from "./utils";

describe("extractLastMessageText", () => {
  it("returns undefined when messages array is empty", () => {
    const result = extractLastMessageText([]);

    expect(result).toBeUndefined();
  });

  it("returns string content of last message", () => {
    const messages: BaseMessage[] = [
      new AIMessage({ content: "First" }),
      new AIMessage({ content: "Last" }),
    ];

    const result = extractLastMessageText(messages);

    expect(result).toBe("Last");
  });

  it("returns last text block from array content", () => {
    const messages: BaseMessage[] = [
      new AIMessage({
        content: [
          { type: "text", text: "First block" },
          { type: "text", text: "Last block" },
        ],
      }),
    ];

    const result = extractLastMessageText(messages);

    expect(result).toBe("Last block");
  });

  it("returns empty string when last message has empty string content", () => {
    const messages: BaseMessage[] = [new AIMessage({ content: "" })];

    const result = extractLastMessageText(messages);

    expect(result).toBe("");
  });

  it("returns undefined when array content has no text blocks", () => {
    const messages: BaseMessage[] = [
      new AIMessage({
        content: [
          { type: "image_url", image_url: { url: "http://example.com" } },
        ],
      }),
    ];

    const result = extractLastMessageText(messages);

    expect(result).toBeUndefined();
  });
});

describe("extractAgentTraceToolResult", () => {
  // Happy path

  it("returns TOOL_RESULT message with pretty-printed JSON for success result", () => {
    // Arrange
    const message = new ToolMessage({
      content: JSON.stringify({ data: { total: 42 }, success: true }),
      name: "sum",
      tool_call_id: "call-1",
    });

    // Act
    const result = extractAgentTraceToolResult(message);

    // Assert
    expect(result).toEqual({
      type: "TOOL_RESULT",
      toolName: "sum",
      output: JSON.stringify({ data: { total: 42 }, success: true }, null, 2),
    });
  });

  it("returns TOOL_RESULT message with same text for plain-text output", () => {
    // Arrange
    const message = new ToolMessage({
      content: "Total: 42",
      name: "sum",
      tool_call_id: "call-1",
    });

    // Act
    const result = extractAgentTraceToolResult(message);

    // Assert
    expect(result).toEqual({
      type: "TOOL_RESULT",
      toolName: "sum",
      output: "Total: 42",
    });
  });

  it("returns TOOL_ERROR message with reason for failure result", () => {
    // Arrange
    const message = new ToolMessage({
      content: JSON.stringify({
        error: "Something went wrong",
        success: false,
      }),
      name: "sum",
      tool_call_id: "call-1",
    });

    // Act
    const result = extractAgentTraceToolResult(message);

    // Assert
    expect(result).toEqual({
      type: "TOOL_ERROR",
      toolName: "sum",
      message: "Something went wrong",
    });
  });
});
